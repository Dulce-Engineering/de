import Utils from "../../../lib/Utils.js?v=2";

/**
 * Service class for interacting with Firebase AI (Gemini).
 */
class AI
{
  /** @type {string} Table name for AI usage metadata in IndexedDB ('ai_usage') */
  static usage_table_name = "ai_usage";

  /** @type {number} Gemini 2.5 Flash input cost in USD per 1M tokens */
  static INPUT_COST_PER_1M = 0.30;

  /** @type {number} Gemini 2.5 Flash output (and thinking) cost in USD per 1M tokens */
  static OUTPUT_COST_PER_1M = 2.50;

  /**
   * Firebase AI module reference.
   * @type {any}
   */
  fb_ai = null;

  /**
   * Firebase App instance.
   * @type {any}
   */
  fb_app = null;

  /**
   * Vertex AI client instance.
   * @type {any}
   */
  ai = null;

  /**
   * Optional callback invoked with usageMetadata after each Prompt call.
   * @type {((usage: Object) => (void | Promise<void>)) | null}
   */
  On_Usage = null;

  // prompts ======================================================================================

  /**
   * Extracts contact, agency, and job details from raw text (e.g. email or job ad).
   * @param {string} text - The raw text of the job description or email to analyze.
   * @param {function(string): (void | Promise<void>)} [notify_fn] - Optional callback to receive progress updates.
   * @returns {Promise<ExtractedJobResult>} A promise that resolves to the structured extracted data.
   */
  async Extract_Job(text, notify_fn)
  {
    const contact_schema =
    {
      type: this.fb_ai.SchemaType.OBJECT,
      properties:
      {
        email:
        {
          type: "string",
          description: "The sender's or contact's email address."
        },
        name:
        {
          type: "string",
          description: "The sender's or contact's fullname as a single string."
        },
        phone:
        {
          type: "string",
          description: "The sender's or contact's phone number."
        },
        position:
        {
          type: "string",
          description: "The sender's or contact's role or position within the agency or company."
        },
      },
    };
    let prompt =
    `
      Analyze the following text about a job opportunity and extract any contact details. 
      This text may be sourced from an email or a job advertisement so if a contact is available it will
      usually be the sender of the email or the contact person for the job ad.
      Job details follow:
      ${text}
    `;
    if (notify_fn) await notify_fn("Extracting contact details...");
    const contact = await this.Prompt(prompt, contact_schema, null, null, "AI.Extract_Job(): extract-contact-details");

    const agency_schema =
    {
      type: this.fb_ai.SchemaType.OBJECT,
      properties:
      {
        address:
        {
          type: "string",
          description: "The agency's physical address."
        },
        email:
        {
          type: "string",
          description: "The agency's corporate email address."
        },
        industry:
        {
          type: "string",
          description: "The industry or sector the job agency operates in."
        },
        name:
        {
          type: "string",
          description: "The agency's official name."
        },
        phone:
        {
          type: "string",
          description: "The agency's contact phone number."
        },
        url:
        {
          type: "string",
          description: "The agency's website URL."
        },
      },
    };
    prompt =
    `
      Analyze the following text about a job opportunity and extract any job agency details. 
      This text may have corporate details of the agency that posted the job or 
      details of the client company that the agency is recruiting for. Only extract
      details of the agency if it is clear that it is an agency that is posting the 
      job ad on behalf of a client company.
      Job details follow:
      ${text}
    `;
    if (notify_fn) await notify_fn("Extracting agency details...");
    const agency = await this.Prompt(prompt, agency_schema, null, null, "AI.Extract_Job(): extract-agency-details");

    const job_schema =
    {
      type: this.fb_ai.SchemaType.OBJECT,
      properties:
      {
        company:
        {
          type: "string",
          description: "The name of the company the job is for."
        },
        duration:
        {
          type: "string",
          description: "The length of time the job is for, if it is a contract role."
        },
        location:
        {
          type: "string",
          description: "The location of the job"
        },
        remuneration:
        {
          type: "number",
          description: "The numerical amount being paid for the job not including units of any kind."
        },
        remuneration_unit:
        {
          type: "string",
          description: "The units of the amount being paid for the job. usually yearly or daily."
        },
        role_title:
        {
          type: "string",
          description: "The job role title."
        },
        role_type:
        {
          type: "string",
          enum: ["Contract", "Fulltime", "Other"],
          description: "Whether the job is a contract, fulltime, or something else."
        },
      },
      required: ["role_title"]
    };
    prompt =
      `
      Analyze the following text about a job opportunity and extract job details. 
      Extract the company name, job duration, location, 
      remuneration amount and units, role title, and role type if available.
      Job details follow:
      ${text}
    `;
    if (notify_fn) await notify_fn("Extracting job details...");
    const job = await this.Prompt(prompt, job_schema, null, null, "AI.Extract_Job(): extract-job-details");

    const details_schema =
    {
      type: this.fb_ai.SchemaType.OBJECT,
      properties:
      {
        description:
        {
          type: "string",
          description: "Any details regarding the job's technical requirements and responsibilities."
        }
      },
    };
    prompt =
      "You are an expert data parsing assistant.Your sole task is to extract the main " +
      "body of a job description from a messy copy - and - pasted text string./n/n" +
      "### CRITICAL RULES:/n" +
      "1. PRESERVE THE CONTENT: Copy the actual job description text(responsibilities, " +
      "requirements, about the company, daily tasks) completely VERBATIM.Do not rewrite, " +
      "summarize, or paraphrase a single sentence./n" +
      "2. EXCLUDE ALL METADATA: Absolutely do not include any metadata.If you see fields " +
      "like Job Title, Location, Salary, Pay Range, Job Type(Full - time / Part - time), " +
      "Benefits list, Date Posted, or Company Name at the top or bottom, IGNORE them " +
      "completely./n" +
      "3. NO EXTRA TEXT: Do not include introductory text like " +
      "'Here is the extracted text:' or any polite sign - offs. Output ONLY the " +
      "extracted job description body text./n/n" +
      "### MESSY INPUT TEXT TO PARSE:/n" + text + "/n/n" +
      "### MAIN BODY JOB DESCRIPTION OUTPUT:";
    if (notify_fn) await notify_fn("Extracting job description...");
    const details = await this.Prompt(prompt, details_schema, null, null, "AI.Extract_Job(): extract-job-description");
    job.description = details.description;

    return { agency, contact, job };
  }

  /**
   * Extracts detailed history for a specific career job from the CV document.
   * @param {CareerJobInput} job - The job node to detail.
   * @param {{ mime_type: string, data: string }} file - The base64 file data of the CV.
   * @returns {Promise<CareerJobDetails | null>} The extracted job details, or null.
   */
  async Extract_Career_Job(job, file)
  {
    const job_schema =
    {
      type: "object",
      properties:
      {
        start_date:
        {
          type: "string",
          nullable: true,
          description: "The starting date of the role in ISO format (YYYY-MM-DD) if available, or just the year (YYYY) if the full date cannot be determined."
        },
        end_date:
        {
          type: "string",
          nullable: true,
          description: "The ending date of the role in ISO format (YYYY-MM-DD) if available, or just the year (YYYY) if the full date cannot be determined."
        },
        work_type:
        {
          type: "string",
          nullable: true,
          description: "The type of work performed (e.g., full-time, part-time, contract).",
          enum: ["full-time", "part-time", "contract", "temp", "casual", "internship", "volunteer", "vacation", "other"],
        },
        location:
        {
          type: "string",
          nullable: true,
          description: "The location of the role. This could be a city, state, or country depending on the level of detail available in the CV."
        },
        company_description:
        {
          type: "string",
          nullable: true,
          description: "An optional description of the company at which the role took place."
        },
        tech:
        {
          type: "string",
          nullable: true,
          description: "The technologies or tools used in the role. This could include programming languages, software, methodologies, or any other relevant technical skills mentioned in the CV."
        },
        responsibilities:
        {
          type: "string",
          nullable: true,
          description: "The responsibilities and duties undertaken in the role."
        },
        projects:
        {
          type: "string",
          nullable: true,
          description: "The projects worked on in the role, accomplishments, or achievements."
        },
        summary:
        {
          type: "string",
          nullable: true,
          description: "Any additional information provided about the job or summary data that may be available."
        },
      },
    };
    const prompt =
      "From the given CV document extract the deatils of the job titled " + job.role_titles + 
      " at company " + job.company + ". Return a single job object with start_date, " +
      "end_date, work_type, location, company description, tech, responsibilities, " +
      "projects, and any role summary details.";
    const job_details = await this.Prompt(prompt, job_schema, file, null, "AI.Extract_Career_Job(): extract-career-job");
    AI.Clean_Empty_Fields(job_details);
    if (job_details)
    {
      job_details.start_date = AI.From_AI_Date(job_details.start_date);
      job_details.end_date = AI.From_AI_Date(job_details.end_date);
    }

    return job_details || null;
  }

  /**
   * Extracts user profile data, education history, and full career history from a CV file blob.
   * @param {Blob} cv_blob - The CV file blob (e.g. PDF).
   * @param {Function} [notify_fn=console.info] - Progress callback function.
   * @returns {Promise<ExtractedCVResult>} The extracted profile, education, and career history.
   */
  async Extract_CV(cv_blob, notify_fn = console.info)
  {
    const base64 = await Utils.Blob_To_Base64(cv_blob);
    const file = { mime_type: cv_blob.type, data: base64 };

    notify_fn("Processing profile...");
    const profile_schema =
    {
      type: "object",
      properties:
      {
        title:
        {
          type: "string",
          nullable: true,
          description: "A short, descriptive headline or role title for this profile (e.g., 'Senior Frontend Engineer')."
        },
        name:
        {
          type: "string",
          nullable: true,
          description: "The full name of the candidate."
        },
        email:
        {
          type: "string",
          nullable: true,
          description: "The candidate's contact email address."
        },
        phone:
        {
          type: "string",
          nullable: true,
          description: "The candidate's contact phone number."
        },
        address:
        {
          type: "string",
          nullable: true,
          description: "The candidate's address, city, state, or location."
        },
        url:
        {
          type: "string",
          nullable: true,
          description: "The candidate's personal portfolio or website URL."
        },
        residency_status:
        {
          type: "string",
          nullable: true,
          description: "The candidate's residency or work authorization status if stated (e.g., Citizen, Permanent Resident, Visa)."
        },
        seek_url:
        {
          type: "string",
          nullable: true,
          description: "The candidate's Seek profile URL if mentioned."
        },
        linkedin_url:
        {
          type: "string",
          nullable: true,
          description: "The candidate's LinkedIn profile URL if mentioned."
        },
        personal_summary:
        {
          type: "string",
          nullable: true,
          description: "A summary, professional profile statement, or objective from the CV."
        },
        skills:
        {
          type: "string",
          nullable: true,
          description: "A summary list of core skills, technical competencies, and abilities from the CV."
        },
        interests:
        {
          type: "string",
          nullable: true,
          description: "Personal interests, hobbies, or activities mentioned in the CV."
        }
      }
    };
    const profile_prompt =
      "Extract the candidate's personal profile information from the following CV document. " +
      "Return an object with name, email, phone, address, url, residency_status, seek_url, linkedin_url, personal_summary, skills, and interests.";
    const profile = await this.Prompt(profile_prompt, profile_schema, file, null, "AI.Extract_CV(): extract-profile-details");
    AI.Clean_Empty_Fields(profile);

    notify_fn("Processing education...");
    const education_schema =
    {
      type: "array",
      items:
      {
        type: "object",
        properties:
        {
          title:
          {
            type: "string",
            description: "The title of the certificate or degree obtained."
          },
          institution:
          {
            type: "string",
            description: "The name of the educational institution."
          },
          year:
          {
            type: "integer",
            description: "The year the education was completed or null if it could not be determined."
          }
        },
        required: ["title", "institution"]
      }
    };
    let prompt =
      "Extract the education history from the following CV document. " +
      "Return a list of education objects, each with title, institution, and year.";
    const educations = await this.Prompt(prompt, education_schema, file, null, "AI.Extract_CV(): extract-education-history");

    notify_fn("Processing career...");
    const career_schema =
    {
      type: "array",
      items:
      {
        type: "object",
        properties:
        {
          role_titles:
          {
            type: "string",
            description: "The name or names of the position held, including any seniority levels or specializations (e.g., 'Software Engineer II', 'Data Scientist - NLP'). If multiple roles were held at the same company, list them all separated by commas."
          },
          company_name:
          {
            type: "string",
            description: "The name of the company where the role was held."
          },
        },
        required: ["role_titles", "company_name"]
      }
    };
    prompt =
      "Extract the career history from the following CV document. " +
      //"Return a list of job objects, each with role_titles, company_name, start_date, end_date, work_type, location, tech, responsibilities, and projects.";
      "Return a list of job objects, each with role_titles and company_name.";
    const career = await this.Prompt(prompt, career_schema, file, null, "AI.Extract_CV(): extract-career-history");

    for (const job of career)
    {
      notify_fn("Processing job " + job.role_titles + "...");
      const job_data = await this.Extract_Career_Job(job, file);
      Object.assign(job, job_data);
    }

    return { profile, educations, career };
  }

  /**
   * Compares the applicant's complete employment timeline against a target job and selects the most relevant roles.
   * Returns all available job IDs when 4 or fewer jobs exist; otherwise selects a minimum of 4 jobs.
   * @param {Array<Object>} career_jobs - The applicant's career history records.
   * @param {import("./Job.js").default} target_job - The target job description.
   * @returns {Promise<number[] | null>} A promise that resolves to an array of selected career job IDs, or null.
   */
  async Select_Best_Jobs(career_jobs, target_job)
  {
    const MIN_SELECTED_JOBS = 4;
    let res = null;

    if (Array.isArray(career_jobs) && career_jobs.length <= MIN_SELECTED_JOBS)
    {
      res = career_jobs.map(j => j.id);
    }
    else if (this.ai && career_jobs && target_job)
    {
      const job_summaries = career_jobs.map(j => (
        {
          id: j.id,
          role_titles: j.role_titles,
          company_name: j.company_name,
          start_date: AI.To_AI_Date(j.start_date),
          end_date: AI.To_AI_Date(j.end_date) || "Present",
          work_type: j.work_type,
          tech: j.tech,
          responsibilities: j.responsibilities,
          projects: j.projects
        }));
      const Schema = this.fb_ai.Schema;
      const schema = Schema.object(
        {
          properties:
          {
            selected_job_ids: Schema.array(
              {
                items: Schema.integer(),
                minItems: MIN_SELECTED_JOBS,
                description:
                  "The unique IDs of the selected career job records (at least 4), sorted in " +
                  "recommended order of appearance."
              }),
            justification: Schema.string(
              {
                description:
                  "A brief professional explanation of why this specific selection " +
                  "represents the strongest strategic fit for the target role."
              })
          },
          required: ["selected_job_ids", "justification"]
        });
      const sys_instruction = `
        You are an expert technical recruiter and resume strategist. Your job is to select the 
        most impactful and chronologically relevant professional roles from an applicant's history 
        to tailor their CV for a specific target job opening.
        
        CRITICAL SELECTION MATRICES:
        1. RECENCY CRITERIA: Always prioritize the applicant's current or most recent role 
          to prevent major, unexplainable gaps at the top of the resume. Select from roles 
          in the last 15 years.
        2. RELEVANCE CRITERIA: Select remaining roles based on technical overlap, 
          architectural alignment, and scope of responsibility demanded by the job description.
        3. EFFICIENCY: Select a minimum of ${MIN_SELECTED_JOBS} roles (typically between ${MIN_SELECTED_JOBS} and 6 roles) 
          that build a compelling narrative for this specific target position.
        
        Do not output conversational markdown text or text block wrappers outside the schema.
      `;
      const prompt = `
        Analyze the applicant's complete employment timeline against the new target job description. 
        Select the optimal historical roles to feature on a tailored CV.

        ### TARGET JOB DESCRIPTION:
        - Title: ${target_job.role_title}
        - Description Text:
        \`\`\`text
        ${target_job.description}
        \`\`\`

        ### COMPLETE APPLICANT EMPLOYMENT HISTORY (JSON):
        \`\`\`json
        ${JSON.stringify(job_summaries, null, 2)}
        \`\`\`

        OUTPUT REQUIREMENT:
        Return a structured JSON object matching the requested schema containing at least ${MIN_SELECTED_JOBS} selected IDs.
      `;

      const ai_res = await this.Prompt(prompt, schema, null, sys_instruction, "AI.Select_Best_Jobs(): select-best-jobs");

      // Build a lookup of valid career job IDs to filter out any hallucinated or duplicate IDs from the AI response
      const valid_ids = new Set(career_jobs.map(j => j.id));
      const selected_ids = [];

      // Keep only valid, unique IDs returned by the AI while preserving its recommended order
      if (Array.isArray(ai_res?.selected_job_ids))
      {
        for (const id of ai_res.selected_job_ids)
        {
          if (valid_ids.has(id) && !selected_ids.includes(id))
          {
            selected_ids.push(id);
          }
        }
      }

      // If the AI returned fewer than the minimum required jobs (or failed), top up using the most recent unselected jobs
      if (selected_ids.length < MIN_SELECTED_JOBS)
      {
        const remaining = career_jobs
          .filter(j => !selected_ids.includes(j.id))
          .sort((a, b) => (b.start_date || 0) - (a.start_date || 0));

        for (const job of remaining)
        {
          if (selected_ids.length >= MIN_SELECTED_JOBS) break;
          selected_ids.push(job.id);
        }
      }

      res = selected_ids;
    }
    else if (career_jobs)
    {
      res = career_jobs.map(j => j.id);
    }

    return res;
  }

  /**
   * Generates a tailored cover letter using the applicant's profile and target job details.
   * @param {FullProfile} profile - The applicant's profile.
   * @param {import("./Job.js").default} job - The target job description (including generated CV if present).
   * @param {Array<Object>} [work_history] - Precalculated work history.
   * @returns {Promise<string | null>} The tailored cover letter text.
   */
  async Generate_Cover_Letter(profile, job, work_history)
  {
    let res = null;

    if (this.ai && job && profile && work_history)
    {
      const applicant_profile = 
      {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        residency_status: profile.residency_status,
        personal_summary: job.cv?.summ_text || profile.personal_summary,
        skills: job.cv?.skills || profile.skills,
        interests: profile.interests,
        education: profile.education
      };

      const prompt = `
        Please generate a tailored cover letter using the following datasets.
        
        ### APPLICANT PROFILE (JSON Data):
        \`\`\`json
        ${JSON.stringify(applicant_profile, null, 2)}
        \`\`\`

        ### WORK HISTORY FROM GENERATED CV (JSON Data):
        \`\`\`json
        ${JSON.stringify(work_history, null, 2)}
        \`\`\`
        
        ### TARGET JOB DESCRIPTION:
        - Role Title: ${job.role_title || ""}
        - Company: ${job.company || ""}
        - Description Text:
        \`\`\`text
        ${job.description}
        \`\`\`
        
        Output only the completed body paragraphs of the cover letter. Do not include any salutations (e.g. 'Dear Hiring Manager') or sign-offs.
      `;
      const sys_instruction = `
        You are an expert career coach and professional copywriter. 
        Your task is to write a compelling, tailored cover letter based on the applicant's profile, their tailored CV work history, and the target job details.
        
        Guidelines:
        1. Highlight specific matches between the applicant's experience and the job's core requirements, specifically aligning with the roles, job titles, and accomplishments in the provided CV work history.
        2. Maintain a professional, confident, yet authentic tone. Avoid buzzwords like "synergy" or "rockstar".
        3. Only generate the cover letter's main body paragraphs. Do not include a header, company details, or applicant contact details.
        4. Do not include any opening salutation or greeting (e.g., "Dear Hiring Manager,", "Dear Manager,", "Dear [Name],") and do not include closing sign-offs (e.g., "Sincerely,", signature), as these are added by the page template layout.
        5. Only use facts and roles present in the provided CV work history and applicant profile. Do not invent metrics or roles.
      `;
      res = await this.Prompt(prompt, null, null, sys_instruction, "AI.Generate_Cover_Letter(): generate-cover-letter");
      if (res)
      {
        // Strip any leading salutation/greeting if generated
        res = res.replace(/^(?:Dear\s+[^\n,]+|To\s+whom\s+it\s+may\s+concern|Greetings)[,:]?\s*\n*/i, "").trim();
      }
    }

    return res;
  }

  /**
   * Crafts a tailored personal summary paragraph for a CV matching a target job.
   * @param {import("./Job.js").default} job - The target job description.
   * @param {FullProfile} profile - The applicant's profile.
   * @returns {Promise<string | null>} The tailored personal summary.
   */
  async Generate_Summary(job, profile)
  {
    let res = null;

    if (this.ai && job && profile)
    {
      const sys_instruction = `
        You are an expert resume writer and career coach. Your task is to craft a highly 
        tailored, impactful "Professional Summary" for a CV (approximately 3-4 sentences). 
        The summary must directly align the applicant's real work history and skills 
        with the core requirements found in the provided job description. Maintain a 
        confident, professional, and sophisticated tone. Avoid generic buzzwords.
      `;
      const prompt = `
        Please write a tailored CV Professional Summary based on the two data sources provided below.

        ### TARGET JOB DESCRIPTION (Pasted Text):
        \`\`\`text
        ${job.description}
        \`\`\`

        ### APPLICANT PROFILE & WORK HISTORY (JSON Data):
        \`\`\`json
        ${JSON.stringify(profile, null, 2)}
        \`\`\`

        ### OUTPUT INSTRUCTIONS:
        - Write a cohesive 3-4 sentence paragraph.
        - Synthesize the applicant's experience to highlight the specific metrics, languages, or architectural preferences demanded by the job description.
        - Do not invent any historical achievements or technologies not explicitly listed in the profile JSON data.
        - Output only the final paragraph text.
      `;
      res = await this.Prompt(prompt, null, null, sys_instruction, "AI.Generate_Summary(): generate-summary");
    }
    else if (profile)
    {
      res = profile.personal_summary;
    }

    return res;
  }

  /**
   * Extracts a filtered, prioritized list of matching skills for a target job.
   * @param {import("./Job.js").default} job - The target job.
   * @param {Array<Object>} career_jobs - The historical jobs containing tech stacks.
   * @param {FullProfile} profile - The user profile containing skills.
   * @returns {Promise<string[] | null>} Array of matching skills.
   */
  async Generate_Skills(job, career_jobs, profile)
  {
    let res = null;
    const SKILL_COUNT = 15;

    if (this.ai && job && career_jobs)
    {
      const skills = career_jobs.map(j => (
        {
          role_titles: j.role_titles,
          company_name: j.company_name,
          tech: j.tech
        }));

      const Schema = this.fb_ai.Schema;
      const schema = Schema.object({
        properties:
        {
          matched_skills: Schema.array(
            {
              items: Schema.string(),
              maxItems: SKILL_COUNT,
              description:
                "The top " + SKILL_COUNT + " most critical and relevant technologies from the " +
                "applicant's history that are explicitly or " +
                "conceptually requested in the job description or might be relevant, " +
                "sorted in descending order of importance. " +
                "Unless explicitly requested EXCLUDE any legacy, deprecated, or " +
                "obsolete tools that are no longer actively maintained or standard " +
                "in modern development environments."
            })
        },
        required: ["matched_skills"]
      });
      const sys_instruction = `
            You are a precise technical data parser. Your job is to compare a list of 
            applicant skills against a raw job description and extract a filtered list 
            of matching or relevant skills. Only include skills that the applicant actually possesses 
            and that are relevant to the requirements, technologies, or architectural concepts 
            mentioned in the job description. Do not add any conversational text or markdown formatting.

            SELECTION RULES:
            1. Unless explicitly requested only include modern, actively utilized, and maintained technologies.
            2. Evaluate their importance relative to the core responsibilities outlined in the job description.
            3. Sort the matching skills in descending order of relevance (highest priority skills first).
            4. Select ONLY the top 10 most relevant matching items. If there are fewer than ${SKILL_COUNT} matches,
              return all available matches. Under no circumstances return more than ${SKILL_COUNT} items.
          `;
      const prompt = `
            Analyze the following data sources to find intersections in technical skills.

            ### TARGET JOB DESCRIPTION:
            - Title: ${job.role_title}
            - Description Text:
            \`\`\`text
            ${job.description}
            \`\`\`

            ### APPLICANT DESCRIPTIONS OF PREVIOUS JOBS:
            \`\`\`json
            ${JSON.stringify(skills, null, 2)}
            \`\`\`

            OUTPUT REQUIREMENT:
            - Filter out any outdated or legacy tech stack items unless explicitly requested.
            - Return a JSON object matching the requested schema containing only the matching skills.
            - Return up to ${SKILL_COUNT} sorted skills.
          `;
      const ai_res = await this.Prompt(prompt, schema, null, sys_instruction, "AI.Generate_Skills(): generate-skills");
      res = ai_res?.matched_skills;
    }
    else if (profile.skills)
    {
      res = profile.skills.split(",");
    }

    return res;
  }

  /**
   * Rewrites details of a single past job experience to align with a target job description.
   * @param {Object} career_job - The historical job entry to rewrite.
   * @param {import("./Job.js").default} target_job - The target job description.
   * @returns {Promise<{ summary: string, bullet_points: string[] } | null>} The rewritten job summary and accomplishments.
   */
  async Generate_Job_Description(career_job, target_job)
  {
    let res = null;

    if (this.ai && career_job && target_job)
    {
      const job_summary =
      {
        role_title: career_job.role_title?.suggested_title || career_job.role_titles,
        company_name: career_job.company_name,
        tech: career_job.tech,
        responsibilities: career_job.responsibilities,
        projects: career_job.projects
      };
      const Schema = this.fb_ai.Schema;
      const schema = Schema.object(
        {
          properties:
          {
            summary: Schema.string(
              {
                description:
                  "A 2-3 sentence high-level overview of the work and responsibilities, framed to match " +
                  "the prospective job's tone and focus. Do NOT include, state, or mention the role/job title."
              }),
            bullet_points: Schema.array(
              {
                items: Schema.string(),
                description:
                  "3 to 5 high-impact, results-oriented bullet points tracking real " +
                  "accomplishments, starting with strong action verbs. Do NOT include the role/job title."
              })
          },
          required: ["summary", "bullet_points"]
        });
      const sys_instruction = `
            You are an elite resume editor specializing in technical role alignment. Your goal 
            is to rewrite the details of a single past job experience so that it speaks directly 
            to the requirements, technical stacks, and core problems outlined in a target job description.
            
            CRITICAL ALIGNMENT RULES:
            1. RE-FRAME, DO NOT FABRICATE: Elevate and emphasize existing technical choices, 
              architectures, or methodologies that overlap with the target role. Never invent 
              new skills, keywords, or metrics that do not exist in the source text.
            2. LANGUAGE TUNING: Use strong, industry-standard action verbs. Match the vocabulary 
              and tone of the prospective job description (e.g., if they ask for "performance optimization", 
              frame relevant past optimization work using those exact structural themes).
            3. BULLET ARCHITECTURE: Each bullet point should ideally tie an action to a technical context 
              and a professional outcome.
            4. EXCLUDE ROLE TITLE: Do NOT include, mention, or reference the role title or job title anywhere 
              in the summary or bullet points (e.g., do not write 'As a [Title]...', 'In this role...', or state 
              the title). The role title is displayed in a separate dedicated field and may be edited independently 
              by the user, so the job description must describe the scope, domain, and achievements without stating the title.
            
            Do not output conversational text or markdown code blocks outside the schema boundaries.
          `;
      const prompt = `
            Please review the target prospective job opening and rewrite the provided historical job entry 
            to optimize its alignment with the new role's requirements.

            ### TARGET PROSPECTIVE JOB DETAILS:
            - Title: ${target_job.role_title}
            - Description Text:
            \`\`\`text
            ${target_job.description}
            \`\`\`

            ### SOURCE HISTORICAL JOB TO REWRITE (JSON):
            \`\`\`json
            ${JSON.stringify(job_summary, null, 2)}
            \`\`\`

            OUTPUT REQUIREMENT:
            - Return a structured JSON object adhering perfectly to the schema containing the rewritten summary 
              and bullet points.
            - STRICT RULE: Do NOT include, mention, or reference the role title anywhere in the summary 
              or bullet points.
          `;
      res = await this.Prompt(prompt, schema, null, sys_instruction, "AI.Generate_Job_Description(): generate-job-description");
    }
    else if (career_job)
    {
      res =
      {
        summary: career_job.responsibilities,
        bullet_points: career_job.projects?.split(/\r?\n|\r/),
      };
    }

    return res;
  }

  /**
   * Suggests an alternate, tailored title for a historical job based on the target job requirements.
   * @param {import("./Profile.js").CareerJobRecord} career_job - The historical job entry.
   * @param {string|null} career_job.role_titles - Original job role title or designations.
   * @param {string|null} [career_job.company_name] - Name of the employer or company.
   * @param {string|null} [career_job.tech] - Technologies, software, tools, and methodologies used.
   * @param {string|null} [career_job.responsibilities] - Duties, responsibilities, and accomplishments.
   * @param {string|null} [career_job.projects] - Projects worked on, deliverables, and outcomes.
   * @param {import("./Job.js").default} target_job - The target job.
   * @returns {Promise<{ suggested_title: string, reasoning: string } | null>} The suggested title and reasoning.
   */
  async Generate_Job_Title(career_job, target_job)
  {
    let res = null;

    if (this.ai && career_job && target_job)
    {
      const job_summary =
      {
        role_titles: career_job.role_titles,
        company_name: career_job.company_name,
        tech: career_job.tech,
        responsibilities: career_job.responsibilities,
        projects: career_job.projects
      };
      const Schema = this.fb_ai.Schema;
      const schema = Schema.object(
      {
        properties:
        {
          suggested_title: Schema.string(
          {
            description: 'The contextually adjusted title for the past job node.'
          }),
          reasoning: Schema.string(
          {
            description: 'A 1-sentence explanation of why this title is an accurate structural match.'
          }),
        },
        required: ['suggested_title', 'reasoning']
      });
      const prompt = `
        You are the core Resume Optimization Engine for jopr, a privacy-focused job tracker.
        Analyze this historical job against the target job requirements to suggest a tailored alternate title.

        ### Title Tailoring Directives:
        1. **Maintain Integrity:** Never inflate a title beyond the user's historical scope (e.g., do not turn a Mid-level developer into a Principal/Lead).
        2. **The Seniority Cap:** If the target role is an Individual Contributor (e.g., "Senior React Engineer") and the past title is a leadership or management tier (e.g., "Team Lead", "Manager"), down-level the suggested title to the appropriate technical tier (e.g., "Senior React Developer"). A lead encompasses senior execution capabilities.
        3. **Tech Stack Injection:** If the target job specifically names a technology stack (e.g., "React", "TypeScript") and the past role's accomplishments verify active usage of that stack, inject the keyword directly into the suggested title.
        4. **Vocabulary Alignment:** Match designator styles if appropriate (e.g., shifting "Frontend Developer" to "UI Engineer" if the target role consistently favors engineering language).

        ### TARGET PROSPECTIVE JOB DETAILS:
        - Title: ${target_job.role_title}
        - Description Text:
        \`\`\`text
        ${target_job.description}
        \`\`\`

        ### SOURCE HISTORICAL JOB TO TAILOR (JSON):
        \`\`\`json
        ${JSON.stringify(job_summary, null, 2)}
        \`\`\`
      `;
      res = await this.Prompt(prompt, schema, null, null, "AI.Generate_Job_Title(): generate-job-title");
    }

    return res;
  }

  // Misc =========================================================================================

  /**
   * Calculates the expected USD cost for a single AI usage record.
   *
   * @param {Object} record - Usage metadata record from 'ai_usage'.
   * @returns {number} Expected cost in USD.
   */
  static Calc_Record_Cost(record)
  {
    if (!record) return 0;

    const input_tokens = Number(record.promptTokenCount) || 0;
    const output_tokens = (Number(record.candidatesTokenCount) || 0) + (Number(record.thoughtsTokenCount) || 0);
    if (input_tokens === 0 && output_tokens === 0 && record.totalTokenCount)
    {
      return ((Number(record.totalTokenCount) || 0) / 1000000) * AI.INPUT_COST_PER_1M;
    }

    const input_cost = (input_tokens / 1000000) * AI.INPUT_COST_PER_1M;
    const output_cost = (output_tokens / 1000000) * AI.OUTPUT_COST_PER_1M;
    return input_cost + output_cost;
  }

  /**
   * Saves a usage metadata record to the 'ai_usage' IndexedDB table.
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {Object} usage - Usage metadata object from Prompt().
   * @returns {Promise<number|string|null>} Saved record ID.
   */
  static Save_Usage(ctx, usage)
  {
    return ctx.db.Save(AI.usage_table_name, usage);
  }

  /**
   * Returns a sorted list of unique usage tags recorded in the 'ai_usage' table.
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @returns {Promise<string[]>} Sorted array of unique tag strings.
   */
  static async Select_Tags(ctx)
  {
    const db = ctx?.db || ctx;
    if (!db?.Select) return [];

    const records = await db.Select(AI.usage_table_name);
    if (!Array.isArray(records) || records.length === 0) return [];

    const tag_set = new Set();
    for (const record of records)
    {
      if (record && !Utils.Is_Empty(record.tag))
      {
        tag_set.add(record.tag);
      }
    }

    return Array.from(tag_set).sort();
  }

  /**
   * Normalizes a date boundary (timestamp in ms, Date instance, or YYYY-MM-DD / ISO date string)
   * into a millisecond timestamp, or null if unspecified/invalid.
   *
   * @param {number|string|Date|null|undefined} date_val - Input date boundary.
   * @param {boolean} [is_end=false] - Whether to use end-of-day (23:59:59.999) for YYYY-MM-DD strings.
   * @returns {number|null} Millisecond timestamp or null.
   */
  static Parse_Date_Bound(date_val, is_end = false)
  {
    if (date_val === null || date_val === undefined || date_val === "") return null;

    if (typeof date_val === "number")
    {
      return Number.isNaN(date_val) ? null : date_val;
    }

    if (date_val instanceof Date)
    {
      const ms = date_val.getTime();
      return Number.isNaN(ms) ? null : ms;
    }

    if (typeof date_val === "string")
    {
      const trimmed = date_val.trim();
      if (!trimmed) return null;

      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed))
      {
        const date_only = Utils.toDateOnly(trimmed);
        const ms = date_only.getTime();
        if (Number.isNaN(ms)) return null;
        return is_end ? (ms + Utils.MILLIS_DAY - 1) : ms;
      }

      const parsed = Date.parse(trimmed);
      return Number.isNaN(parsed) ? null : parsed;
    }

    return null;
  }

  /**
   * Maps a stat value_type alias or property name to the canonical property name on an ai_usage record.
   *
   * @param {string|null|undefined} value_type - Requested metric type.
   * @returns {string|null} Canonical field name or null.
   */
  static Resolve_Stat_Field(value_type)
  {
    if (!value_type || typeof value_type !== "string") return null;

    const normalized = value_type.trim().toLowerCase().replace(/[\s-]+/g, "_");
    switch (normalized)
    {
      case "totaltokencount":
      case "total_token_count":
      case "total_tokens":
      case "tokens":
        return "totalTokenCount";

      case "execution_time":
      case "time":
        return "execution_time";

      case "response_size":
      case "size":
        return "response_size";

      case "prompttokencount":
      case "prompt_token_count":
      case "prompt_tokens":
        return "promptTokenCount";

      case "candidatestokencount":
      case "candidates_token_count":
      case "candidates_tokens":
        return "candidatesTokenCount";

      case "thoughtstokencount":
      case "thoughts_token_count":
      case "thoughts_tokens":
        return "thoughtsTokenCount";

      case "cost":
      case "expected_cost":
        return "cost";

      case "call_count":
      case "calls":
      case "count":
        return "call_count";

      default:
        return value_type.trim();
    }
  }

  /**
   * Calculates a single cumulative usage statistic from the 'ai_usage' table filtered by
   * start date, end date, tag, and value type.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {number|string|Date|null} start_date - Optional lower timestamp/date boundary (inclusive).
   * @param {number|string|Date|null} end_date - Optional upper timestamp/date boundary (inclusive).
   * @param {string|null} tag - Usage tag to match (or null/empty to match all tags).
   * @param {"totalTokenCount"|"total_tokens"|"total tokens"|"execution_time"|"execution time"|"response_size"|"response size"|"cost"|"expected_cost"|"call_count"|"calls"|"count"|string} value_type - The metric field to sum.
   * @returns {Promise<number>} Cumulative sum for the matching usage records.
   */
  static async Select_Stat(ctx, start_date, end_date, tag, value_type)
  {
    if (
      typeof start_date === "object" &&
      start_date !== null &&
      !(start_date instanceof Date)
    )
    {
      ({ start_date, end_date, tag, value_type } = start_date);
    }

    const db = ctx?.db || ctx;
    if (!db?.Select) return 0;

    const start_ms = AI.Parse_Date_Bound(start_date, false);
    const end_ms = AI.Parse_Date_Bound(end_date, true);
    const field_name = AI.Resolve_Stat_Field(value_type);
    if (!field_name) return 0;

    const where_fn = (item) =>
    {
      if (!item) return false;
      if (!Utils.Is_Empty(tag) && item.tag !== tag) return false;
      if (start_ms !== null)
      {
        if (typeof item.timestamp !== "number" || item.timestamp < start_ms) return false;
      }
      if (end_ms !== null)
      {
        if (typeof item.timestamp !== "number" || item.timestamp > end_ms) return false;
      }
      return true;
    };

    const records = await db.Select(AI.usage_table_name, where_fn);
    if (!Array.isArray(records) || records.length === 0) return 0;

    if (field_name === "call_count")
    {
      return records.length;
    }

    let total = 0;
    for (const record of records)
    {
      if (field_name === "cost")
      {
        total += AI.Calc_Record_Cost(record);
      }
      else
      {
        const raw_val = record[field_name] ?? (field_name === "totalTokenCount" ? record.total_tokens : undefined);
        const num_val = Number(raw_val);
        if (!Number.isNaN(num_val))
        {
          total += num_val;
        }
      }
    }

    return total;
  }

  /**
   * Instance method forwarding to AI.Select_Stat.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {number|string|Date|null} start_date - Optional lower timestamp/date boundary (inclusive).
   * @param {number|string|Date|null} end_date - Optional upper timestamp/date boundary (inclusive).
   * @param {string|null} tag - Usage tag to match.
   * @param {string} value_type - The metric field to sum.
   * @returns {Promise<number>} Cumulative sum for the matching usage records.
   */
  Select_Stat(ctx, start_date, end_date, tag, value_type)
  {
    return AI.Select_Stat(ctx, start_date, end_date, tag, value_type);
  }

  /**
   * Creates and initializes a new instance of the AI class.
   * @param {any} fb_app - The Firebase app module/SDK instance.
   * @param {any} fb_ai - The Firebase AI module/SDK instance.
   * @param {any} [existing_app=null] - Pre-initialized Firebase App instance.
   * @returns {Promise<AI | null>} A promise that resolves to the initialized AI instance, or null if initialization fails.
   */
  static async New(fb_app, fb_ai, existing_app = null)
  {
    let res = null;
    let app = existing_app;

    if (!app && fb_app)
    {
      const apps = fb_app.getApps ? fb_app.getApps() : [];
      if (apps.length > 0 && fb_app.getApp)
      {
        app = fb_app.getApp();
      }
      else
      {
        const response = await fetch("/__/firebase/init.json");
        if (response.ok)
        {
          const fb_config = await response.json();
          app = fb_app.initializeApp(fb_config);
        }
      }
    }

    if (app && fb_ai?.getAI)
    {
      res = new AI();
      res.fb_ai = fb_ai;
      res.fb_app = app;
      res.ai = fb_ai.getAI(app, { backend: new fb_ai.GoogleAIBackend() });
    }

    return res;
  }

  /**
   * @param {Context} ctx
   * @param {object} prospective_job
   * @param {object} profile
   * @param {function} [notify_fn]
   * @param {object} [options]
   */
  async Generate_CV(ctx, prospective_job, profile, notify_fn = console.info, options = {})
  {
    let cv = {};

    if (profile)
    {
      cv.profile = profile;

      notify_fn("Generating CV...");
      await Utils.sleep(1500);

      notify_fn("Generating profile...");
      cv.summ_text = await this.Generate_Summary(prospective_job, cv.profile);

      notify_fn("Generating skills list...");
      const where = i => i.profile_id == cv.profile.id;
      // career_jobs represents the applicants full work history at the time of cv gen
      cv.career_jobs = await ctx.Profile.Job_Select(ctx, where);
      cv.skills = await this.Generate_Skills(prospective_job, cv.career_jobs, cv.profile);

      notify_fn("Selecting jobs...");
      const best_job_ids = await this.Select_Best_Jobs(cv.career_jobs, prospective_job);
      if (best_job_ids)
      {
        // best_jobs are previous jobs tailored to the target job
        cv.best_jobs = cv.career_jobs.filter(j => best_job_ids.includes(j.id));
        for (const job of cv.best_jobs)
        {
          if (!options?.ignore_titles)
          {
            notify_fn("Generating " + job.company_name + " job title...");
            job.role_title = await this.Generate_Job_Title(job, prospective_job);
          }
          else
          {
            job.role_title = { suggested_title: job.role_titles, reasoning: "" };
          }

          notify_fn("Generating " + job.company_name + " job description...");
          job.tailored_job = await this.Generate_Job_Description(job, prospective_job);
        }
      }

      notify_fn("Adding other jobs...");
      cv.legacy_jobs = await ctx.Profile.Job_Select_Recent(ctx, where);
      if (cv.legacy_jobs)
      {
        for (const cv_job of cv.legacy_jobs)
        {
          AI.Render_Date_Strs(cv_job, cv.legacy_jobs);
        }
      }

      notify_fn("Adding education...");
      cv.edu_items = await ctx.Profile.Edu_Select(ctx, where);

      notify_fn("Adding projects...");
      cv.projects = await ctx.Project.Select(ctx, where);

      notify_fn();
    }

    return cv;
  }

  /**
   * Extracts formatted work history records from the job's generated CV or profile.
   * @param {import("./Job.js").default} job - The target job record containing any generated CV.
   * @returns {Array<Object>} Array of formatted work history objects.
   */
  Get_Work_History(job)
  {
    let work_history = null;

    if (job?.cv?.best_jobs)
    {
      work_history = job.cv.best_jobs
        .filter(j => j.is_visible !== false)
        .map(j => ({
          role_title: j.role_title?.suggested_title || j.role_title || j.role_titles,
          company_name: j.company_name,
          dates: j.tailored_date_str || j.date_info?.range_str || undefined,
          summary: j.tailored_job?.summary || j.summary || j.responsibilities,
          accomplishments: j.tailored_job?.bullet_points || j.projects,
          tech: j.tech
        }));
    }
    else if (job?.cv?.career_jobs)
    {
      work_history = job.cv.career_jobs.map(j => ({
        role_title: j.role_titles,
        company_name: j.company_name,
        dates: j.date_info?.range_str || undefined,
        summary: j.responsibilities || j.summary,
        accomplishments: j.projects,
        tech: j.tech
      }));
    }

    return work_history;
  }

  /**
   * Sends a structured generation request to the AI model.
   * @param {string} prompt - The user prompt.
   * @param {Object | null} [schema] - Optional response schema for structured JSON output.
   * @param {{ mime_type: string, data: string } | null} [file] - Optional inline file attachments.
   * @param {string | null} [sys_instruction] - Optional system instructions.
   * @param {string | null} [usage_tag] - Optional tag to record the prompt's intention on the usageMetadata object.
   * @returns {Promise<any>} The parsed JSON object response (if schema is specified) or raw text response.
   */
  async Prompt(prompt, schema, file, sys_instruction, usage_tag)
  {
    //console.log("AI.Prompt(): entry");

    const model_config =
    {
      //model: "gemini-2.5-flash-lite",
      model: "gemini-2.5-flash",
      generationConfig:
      {
        temperature: 0.1
      },
      requestOptions:
      {
        timeout: 120000
      }
    };

    if (schema)
    {
      model_config.generationConfig.responseSchema = schema;
      model_config.generationConfig.responseMimeType = "application/json";
    }
    if (sys_instruction)
    {
      model_config.systemInstruction = sys_instruction;
    }

    let model = null;
    try { model = this.fb_ai.getGenerativeModel(this.ai, model_config); }
    catch (error)
    {
      console.warn(error);
      model = null;
    }

    let prompt_res = null;
    if (model)
    {
      let result = null;
      const start_time = Date.now();
      try
      {
        if (file)
        {
          const inlineData = { mimeType: file.mime_type, data: file.data };
          result = await model.generateContent([prompt, { inlineData }]);
        }
        else
        {
          result = await model.generateContent(prompt);
        }
      }
      catch (error)
      {
        console.warn(error);
        result = null;
      }

      if (result)
      {
        const end_time = Date.now();
        const text_res = result.response.text();
        prompt_res = text_res;

        if (typeof this.On_Usage === "function" && result.response.usageMetadata)
        {
          const usage = result.response.usageMetadata;
          usage.tag = usage_tag;
          usage.execution_time = end_time - start_time;
          usage.response_size = text_res ? text_res.length : 0;
          usage.timestamp = end_time;
          await this.On_Usage(usage);
        }

        if (schema)
        {
          try { prompt_res = JSON.parse(text_res); }
          catch (error)
          {
            console.warn(error);
            console.warn("AI.Prompt(): text_res =", text_res);
            prompt_res = null;
          }
        }
      }
    }

    return prompt_res;
  }

  /**
   * Converts a millisecond timestamp to a standard YYYY-MM-DD date string.
   * Returns null when `ms` is null, undefined, or not a valid timestamp.
   * @param {number|null|undefined} ms - Millisecond timestamp.
   * @returns {string|null} The formatted date string, or null.
   */
  static To_AI_Date(ms)
  {
    if (ms === null || ms === undefined || ms === "")
    {
      return null;
    }

    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
  }

  /**
   * Parses an AI-extracted date string (YYYY-MM-DD, YYYY-MM, YYYY, or parseable date)
   * or numeric timestamp into Unix milliseconds, returning null for empty/current/invalid values.
   * @param {number|string|null|undefined} date_val - Raw date returned by the AI model.
   * @returns {number|null} Timestamp in Unix milliseconds, or null.
   */
  static From_AI_Date(date_val)
  {
    if (date_val === null || date_val === undefined || date_val === "")
    {
      return null;
    }

    if (typeof date_val === "number")
    {
      return Number.isFinite(date_val) ? date_val : null;
    }

    if (typeof date_val === "string")
    {
      const trimmed = date_val.trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || lower === "present" || lower === "current" || lower === "now")
      {
        return null;
      }

      const year_only = /^(\d{4})$/.exec(trimmed);
      if (year_only)
      {
        return Date.UTC(parseInt(year_only[1], 10), 0, 1);
      }

      const year_month = /^(\d{4})-(\d{2})$/.exec(trimmed);
      if (year_month)
      {
        return Date.UTC(parseInt(year_month[1], 10), parseInt(year_month[2], 10) - 1, 1);
      }

      const iso_date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
      if (iso_date)
      {
        return Date.UTC(parseInt(iso_date[1], 10), parseInt(iso_date[2], 10) - 1, parseInt(iso_date[3], 10));
      }

      const parsed = Date.parse(trimmed);
      return Number.isNaN(parsed) ? null : parsed;
    }

    return null;
  }

  static Clean_Empty_Fields(obj)
  {
    if (obj)
    {
      // Post-processing cleanup to guarantee no "null" or "undefined" strings leak through
      for (const [key, value] of Object.entries(obj))
      {
        if (typeof value === "string")
        {
          const trimmed = value.trim().toLowerCase();
          if (trimmed === "null" || trimmed === "undefined" || trimmed === "n/a" || trimmed === "")
          {
            obj[key] = null;
          }
        }
      }
    }
  }

  static Render_Date_Strs(job, all_jobs)
  {
    if (job.date_info === null || job.date_info === undefined)
    {
      const start_date = job.start_date;

      //const next_job = AI.Get_Next_Job(job, all_jobs);
      //const end_date = next_job ? next_job.start_date : job.end_date;
      const end_date = job.end_date;
      
      const duration_str = AI.Duration_Str(start_date, end_date);
      const start_date_str = AI.Render_Date(start_date);
      const end_date_str = AI.Render_Date(end_date);
      const range_str = start_date_str + " - " + end_date_str;
      job.date_info = { start_date_str, end_date_str, duration_str, range_str };
    }
  }

  static Get_Next_Job(job, all_jobs)
  {
    let res = null;

    const jobs_after = all_jobs.filter(j => j.start_date > job.start_date);
    if (!Utils.Is_Empty(jobs_after))
    {
      let min_job = jobs_after[0];
      let min_dt = min_job.start_date - job.start_date;
      for (const job_after of jobs_after)
      {
        const dt = job_after.start_date - job.start_date;
        if (dt < min_dt)
        {
          min_dt = dt;
          min_job = job_after;
        }
      }
      res = min_job;
    }

    return res;
  }

  static Duration_Str(start_time, end_time)
  {
    let res = "";

    if (start_time && end_time)
    {
      const diff_ms = end_time - start_time;
      const diff_years = diff_ms / (1000 * 60 * 60 * 24 * 365);
      //res = diff_years.toFixed(1) + " years";

      res = diff_years.toLocaleString('en-US',
        {
          minimumFractionDigits: 0,
          maximumFractionDigits: 1
        }) + " years";
    }

    return res;
  }

  static Render_Date(date_ms)
  {
    let res = "";

    if (date_ms)
    {
      const date = new Date(date_ms);
      const month_name = date.toLocaleString('default', { month: 'long' });
      const year = date.getFullYear();
      res = month_name + " " + year;
    }

    return res;
  }
}

export default AI;