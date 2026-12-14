/**
 * Profile entity stored in the 'profiles' IndexedDB table.
 * @typedef {Object} UserProfile
 * @property {number|string} [id] Unique identifier for the profile.
 * @property {string|null} [title] Profile title / identifier name.
 * @property {boolean} [active] Whether this profile is active.
 * @property {string|null} [name] Full name of the user.
 * @property {string|null} [email] Contact email address.
 * @property {string|null} [phone] Contact phone number.
 * @property {string|null} [address] Street/postal address.
 * @property {string|null} [url] Personal website or portfolio URL.
 * @property {string|null} [residency_status] Work/residency authorization status (e.g., Permanent Resident).
 * @property {string|null} [seek_url] URL to Seek profile.
 * @property {string|null} [linkedin_url] URL to LinkedIn profile.
 * @property {string|string[]|null} [personal_summary] Personal biography or attributes summary.
 * @property {string|string[]|null} [skills] Technical and professional skills.
 * @property {string|string[]|null} [interests] Personal interests and hobbies.
 */

/**
 * Education or certification record stored in the 'education' IndexedDB table.
 * @typedef {Object} EducationRecord
 * @property {number|string} [id] Unique identifier for the education entry.
 * @property {number|string} [profile_id] ID of the associated profile.
 * @property {string|null} title Name of qualification, degree, or certificate.
 * @property {string|null} institution Educational institution or issuing organisation.
 * @property {number|string|null} [year] Year of completion or graduation.
 */

/**
 * Career role or work experience record stored in the 'career' IndexedDB table.
 * @typedef {Object} CareerJobRecord
 * @property {number|string} [id] Unique identifier for the career role.
 * @property {number|string} [profile_id] ID of the associated profile.
 * @property {string|null} role_titles Job role title or designations.
 * @property {string|null} [company_name] Name of the employer or company.
 * @property {string|null} [company] Alternative company name property.
 * @property {'full-time'|'part-time'|'contract'|'temp'|'casual'|'internship'|'volunteer'|'vacation'|'other'|string|null} [work_type] Type of employment arrangement.
 * @property {string|null} [location] Geographical location (city, state, country, or remote).
 * @property {string|null} [summary] Role summary or overview description.
 * @property {string|null} [company_description] Description of the company/employer.
 * @property {string|null} [tech] Technologies, software, tools, and methodologies utilized.
 * @property {string|null} [responsibilities] Duties, responsibilities, and accomplishments.
 * @property {string|null} [projects] Projects worked on, deliverables, and outcomes.
 * @property {number|null} [start_date] Starting date as a Unix timestamp in milliseconds.
 * @property {number|null} [end_date] Ending date as a Unix timestamp in milliseconds, or null if current.
 */

/**
 * Combined profile dossier structure containing user profile, education, and career history.
 * @typedef {Object} FullProfile
 * @property {number|string} [id] Profile identifier.
 * @property {string} [name] User name.
 * @property {string} [email] Contact email.
 * @property {string} [phone] Contact phone.
 * @property {string} [address] Address.
 * @property {string} [url] Website URL.
 * @property {string} [residency_status] Residency status.
 * @property {string} [seek_url] Seek profile URL.
 * @property {string} [linkedin_url] LinkedIn profile URL.
 * @property {string} [personal_summary] Personal attributes/summary.
 * @property {string} [skills] Skills.
 * @property {string} [interests] Interests.
 * @property {Array<CareerJobRecord>} [work_history] Career employment history.
 * @property {Array<CareerJobRecord>} [job_history] Alias for work_history.
 * @property {Array<EducationRecord>} [education] Education and certifications.
 */

/**
 * Data access and management service for Profile, Education, and Career tables in IndexedDB.
 */
class Profile
{
  /** @type {string} Table name for user profiles in IndexedDB ('profiles') */
  static table_name = "profiles";
  /** @type {string} Table name for education records in IndexedDB ('education') */
  static edu_table_name = "education";
  /** @type {string} Table name for career/work history in IndexedDB ('career') */
  static job_table_name = "career";
  /** @type {string} Table name for project records in IndexedDB ('projects') */
  static project_table_name = "projects";

  /**
   * Selects the first profile record from the 'profiles' table.
   * @param {Context} ctx - Application context containing db.
   * @returns {Promise<UserProfile|null>} The first user profile or null if none exists.
   */
  static async Select_First(ctx)
  {
    let profile = null;
    const profiles = await ctx.db.Select(Profile.table_name);
    if (profiles && profiles.length > 0)
    {
      profile = profiles.find(p => p.active) || profiles[0];
    }
    return profile;
  }

  /**
   * Selects the first non-empty profile record from the 'profiles' table.
   * @param {Context} ctx - Application context containing db and Utils.
   * @returns {Promise<UserProfile|null>} The user profile object or null.
   */
  static async Select(ctx)
  {
    let profile = null;
    const profiles = await ctx.db.Select(Profile.table_name);
    if (profiles)
    {
      profile = profiles.find(p => p.active) || (!ctx.Utils.Is_Empty(profiles) ? profiles[0] : null);
    }
    return profile;
  }

  static Select_Active(ctx)
  {
    return ctx.db.Select_First(Profile.table_name, p => p.active === true);
  }

  static async Select_All(ctx)
  {
    return ctx.db.Select(Profile.table_name);
  }

  /**
   * Selects a profile record by its ID from the 'profiles' table.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - Profile record ID.
   * @returns {Promise<UserProfile|null>} The profile record or null.
   */
  static Select_By_Id(ctx, id)
  {
    return ctx.db.Select_By_Id(Profile.table_name, id);
  }

  /**
   * Generates HTML option elements for profile selection.
   * @param {Context} ctx - Application context.
   * @returns {Promise<string|null>} HTML string of <option> tags.
   */
  static async Get_Options(ctx)
  {
    let html = null;
    const objs = await Profile.Select(ctx);
    if (objs)
    {
      html =
        "<option>None</option>" +
        "<option value='new'>New thing</option>";
      for (const obj of objs)
      {
        html += "<option value='" + obj.id + "'>" + obj.name + "</option>";
      }
    }

    return html;
  }

  static async Is_Blank_Install(ctx)
  {
    const profile_count = await  ctx.db.Count(Profile.table_name);
    return profile_count < 1;
  }

  static To_Profile(form_data)
  {
    const profile =
    {
      id: form_data.id,
      title: form_data.title?.trim() || null,
      active: form_data.active === true,
      name: form_data.name?.trim() || null,
      address: form_data.address?.trim() || null,
      seek_url: form_data.seek_url?.trim() || null,
      linkedin_url: form_data.linkedin_url?.trim() || null,
      residency_status: form_data.residency_status?.trim() || null,
      personal_summary: 
        typeof form_data.personal_summary === "string" ? 
        (form_data.personal_summary.trim() || null) : 
        (form_data.personal_summary || null),
      skills: 
        typeof form_data.skills === "string" ? 
        (form_data.skills.trim() || null) : 
        (form_data.skills || null),
      interests: 
        typeof form_data.interests === "string" ? 
        (form_data.interests.trim() || null) : 
        (form_data.interests || null),
      email: form_data.email?.trim() || null,
      phone: form_data.phone?.trim() || null,
      url: form_data.url?.trim() || null,
    };
    return profile;
  }

  //Insert
  //Update

  /**
   * Saves or updates a user profile record in the 'profiles' table.
   * @param {Context} ctx - Application context containing db.
   * @param {UserProfile|Object} form_data - Profile form data to save.
   * @returns {Promise<boolean|number|string>} Result of the database save operation.
   */
  static async Save(ctx, form_data)
  {
    const profile = Profile.To_Profile(form_data);
    const active_id = await ctx.db.Save(Profile.table_name, profile);
    await Profile.Set_Active_Status(ctx, profile.active, active_id);

    return active_id;
  }

  static async Set_Active_Status(ctx, active, active_id)
  {
    if (active === true) // set all other profiles to inactive
    {
      const where = p => p.id != active_id;
      const other_profiles = await ctx.db.Select(Profile.table_name, where);
      if (other_profiles)
      {
        for (const profile of other_profiles)
        {
          profile.active = false;
          await ctx.db.Save(Profile.table_name, profile);
        }
      }
    }
    else // ensure at least one profile is active
    {
      const active_profile = await Profile.Select_Active(ctx);
      if (!active_profile)
      {
        const profile = await ctx.db.Select_First(Profile.table_name, null, null, 1);
        if (profile)
        {
          profile.active = true;
          await ctx.db.Save(Profile.table_name, profile);
        }
      }
    }
  }

  /**
   * Deletes a profile record by ID from the 'profiles' table along with all
   * associated career, education, and project records. If the deleted profile
   * was active, promotes another remaining profile to active.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - The ID of the profile record to delete.
   * @returns {Promise<boolean>} Whether the record was deleted.
   */
  static async Delete(ctx, id)
  {
    const is_deleted = await ctx.db.Delete(Profile.table_name, [id]);
    if (is_deleted)
    {
      const jobs = await Profile.Job_Select(ctx, j => j.profile_id == id);
      if (jobs && jobs.length > 0)
      {
        await ctx.db.Delete(Profile.job_table_name, jobs.map(j => j.id));
      }

      const edus = await Profile.Edu_Select(ctx, e => e.profile_id == id);
      if (edus && edus.length > 0)
      {
        await ctx.db.Delete(Profile.edu_table_name, edus.map(e => e.id));
      }

      const projects = ctx.Project
        ? await ctx.Project.Select(ctx, p => p.profile_id == id)
        : await ctx.db.Select(Profile.project_table_name, p => p.profile_id == id);
      if (projects && projects.length > 0)
      {
        await ctx.db.Delete(Profile.project_table_name, projects.map(p => p.id));
      }

      await Profile.Set_Active_Status(ctx, false, null);
    }

    return is_deleted;
  }

  /**
   * Creates a duplicate of an existing profile along with its career, education, and project records.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} profile_id - ID of the profile to copy.
   * @returns {Promise<number|string|null>} ID of the newly created profile, or null.
   */
  static async Copy(ctx, profile_id)
  {
    let new_profile_id = null;

    const orig_profile = await Profile.Select_By_Id(ctx, profile_id);
    if (orig_profile)
    {
      const copy_profile = { ...orig_profile };
      delete copy_profile.id;
      copy_profile.title = "Copy of " + (orig_profile.title || orig_profile.name || "Untitled Profile");
      copy_profile.active = false;

      if (Array.isArray(orig_profile.personal_summary))
      {
        copy_profile.personal_summary = [...orig_profile.personal_summary];
      }
      if (Array.isArray(orig_profile.skills))
      {
        copy_profile.skills = [...orig_profile.skills];
      }
      if (Array.isArray(orig_profile.interests))
      {
        copy_profile.interests = [...orig_profile.interests];
      }

      new_profile_id = await Profile.Save(ctx, copy_profile);

      if (new_profile_id)
      {
        const jobs = await Profile.Job_Select(ctx, j => j.profile_id == profile_id);
        if (jobs && jobs.length > 0)
        {
          for (const job of jobs)
          {
            const copy_job = { ...job };
            delete copy_job.id;
            copy_job.profile_id = new_profile_id;
            await Profile.Job_Save(ctx, copy_job);
          }
        }

        const edus = await Profile.Edu_Select(ctx, e => e.profile_id == profile_id);
        if (edus && edus.length > 0)
        {
          for (const edu of edus)
          {
            const copy_edu = { ...edu };
            delete copy_edu.id;
            copy_edu.profile_id = new_profile_id;
            await Profile.Edu_Save(ctx, copy_edu);
          }
        }

        const projects = ctx.Project
          ? await ctx.Project.Select(ctx, p => p.profile_id == profile_id)
          : await ctx.db.Select(Profile.project_table_name, p => p.profile_id == profile_id);
        if (projects && projects.length > 0)
        {
          for (const project of projects)
          {
            const copy_project = { ...project };
            delete copy_project.id;
            copy_project.profile_id = new_profile_id;
            if (ctx.Project)
            {
              await ctx.Project.Save(ctx, copy_project);
            }
            else
            {
              await ctx.db.Save(Profile.project_table_name, copy_project);
            }
          }
        }
      }
    }

    return new_profile_id;
  }

  /**
   * Builds a complete export bundle for a single profile including all associated
   * education, career history, and project records.
   *
   * @param {Context} ctx - Application context containing db and Project.
   * @param {number|string|null} [id] - Profile ID to export (defaults to active/first profile).
   * @returns {Promise<{employee_profile: UserProfile, education: EducationRecord[], job_history: CareerJobRecord[], projects: Object[]}|null>}
   */
  static async Export(ctx, id)
  {
    const employee_profile = id ? await Profile.Select_By_Id(ctx, id) : await Profile.Select_First(ctx);
    if (!employee_profile)
    {
      return null;
    }

    const target_profile_id = employee_profile.id;
    const education = (await Profile.Edu_Select(ctx, e => e.profile_id == target_profile_id)) || [];
    const job_history = (await Profile.Job_Select(ctx, j => j.profile_id == target_profile_id)) || [];
    const projects = (ctx.Project
      ? await ctx.Project.Select(ctx, p => p.profile_id == target_profile_id)
      : await ctx.db.Select(Profile.project_table_name, p => p.profile_id == target_profile_id)) || [];

    return {
      employee_profile,
      education,
      job_history,
      projects
    };
  }

  /**
   * Builds a complete export bundle for all profiles, each paired with its associated
   * education, career history, and project records.
   *
   * @param {Context} ctx - Application context containing db and Project.
   * @returns {Promise<{profiles: Array<{employee_profile: UserProfile, education: EducationRecord[], job_history: CareerJobRecord[], projects: Object[]}>}|null>}
   */
  static async Export_All(ctx)
  {
    const profiles = await Profile.Select_All(ctx);
    if (!profiles || profiles.length === 0)
    {
      return null;
    }

    const exported_profiles = [];
    for (const profile of profiles)
    {
      const exported = await Profile.Export(ctx, profile.id);
      if (exported)
      {
        exported_profiles.push(exported);
      }
    }

    return { profiles: exported_profiles };
  }

  /**
   * Normalizes single-profile, multi-profile (`{ profiles: [...] }`), or array import payloads
   * into an array of profile export bundles.
   *
   * @param {Object|Array} import_data - Parsed JSON data from a profile export file.
   * @returns {Array<{employee_profile: UserProfile, education: EducationRecord[], job_history: CareerJobRecord[], projects: Object[]}>}
   */
  static Normalize_Import_Bundles(import_data)
  {
    if (!import_data || typeof import_data !== "object")
    {
      return [];
    }

    let raw_bundles = [];
    if (Array.isArray(import_data))
    {
      raw_bundles = import_data;
    }
    else if (Array.isArray(import_data.profiles))
    {
      raw_bundles = import_data.profiles;
    }
    else if (import_data.employee_profile || import_data.profile)
    {
      raw_bundles = [import_data];
    }

    return raw_bundles
      .map(entry =>
      {
        if (!entry || typeof entry !== "object") return null;
        const profile = entry.employee_profile || entry.profile || (entry.title || entry.name || entry.email ? entry : null);
        if (!profile || typeof profile !== "object") return null;

        return {
          employee_profile: profile,
          education: Array.isArray(entry.education) ? entry.education : [],
          job_history: Array.isArray(entry.job_history)
            ? entry.job_history
            : (Array.isArray(entry.career)
              ? entry.career
              : (Array.isArray(entry.work_history) ? entry.work_history : [])),
          projects: Array.isArray(entry.projects) ? entry.projects : []
        };
      })
      .filter(Boolean);
  }

  /**
   * Imports one or more profiles along with their associated education, career history,
   * and project records. Always inserts new records (strips existing IDs) so existing
   * profiles are never overwritten.
   *
   * @param {Context} ctx - Application context containing db and Project.
   * @param {Object|Array} import_data - Single profile bundle, `{ profiles: [...] }` bundle, or array of bundles.
   * @returns {Promise<Array<number|string>>} IDs of the newly added profiles.
   */
  static async Import(ctx, import_data)
  {
    const bundles = Profile.Normalize_Import_Bundles(import_data);
    const created_ids = [];
    if (bundles.length === 0)
    {
      return created_ids;
    }

    const existing_active = await Profile.Select_Active(ctx);
    let has_active = Boolean(existing_active);

    for (const bundle of bundles)
    {
      const new_profile = { ...bundle.employee_profile };
      delete new_profile.id;
      new_profile.active = !has_active && new_profile.active === true;

      if (Array.isArray(bundle.employee_profile.personal_summary))
      {
        new_profile.personal_summary = [...bundle.employee_profile.personal_summary];
      }
      if (Array.isArray(bundle.employee_profile.skills))
      {
        new_profile.skills = [...bundle.employee_profile.skills];
      }
      if (Array.isArray(bundle.employee_profile.interests))
      {
        new_profile.interests = [...bundle.employee_profile.interests];
      }

      const new_profile_id = await Profile.Save(ctx, new_profile);
      if (!new_profile_id) continue;

      has_active = true;
      created_ids.push(new_profile_id);

      for (const edu of bundle.education)
      {
        const new_edu = { ...edu };
        delete new_edu.id;
        new_edu.profile_id = new_profile_id;
        await Profile.Edu_Save(ctx, new_edu);
      }

      for (const job of bundle.job_history)
      {
        const new_job = { ...job };
        delete new_job.id;
        new_job.profile_id = new_profile_id;
        await Profile.Job_Save(ctx, new_job);
      }

      for (const project of bundle.projects)
      {
        const new_project = { ...project };
        delete new_project.id;
        new_project.profile_id = new_profile_id;
        if (ctx.Project)
        {
          await ctx.Project.Save(ctx, new_project);
        }
        else
        {
          await ctx.db.Save(Profile.project_table_name, new_project);
        }
      }
    }

    return created_ids;
  }

  // jobs =====================================================================

  /**
   * Selects legacy career roles older than a set of excluded jobs up to 20 years ago.
   * @param {Context} ctx - Application context containing Utils and db.
   * @param {Array<number|string>} exclude_ids - IDs of current/featured jobs to exclude.
   * @returns {Promise<CareerJobRecord[]>} Array of legacy career records.
   */
  static async Job_Select_Legacy(ctx, exclude_ids)
  {
    const exclude_jobs = 
      await Profile.Job_Select(ctx, j => exclude_ids.includes(j.id));
    const last_job = exclude_jobs[exclude_jobs.length - 1];
    const older_jobs =
      await Profile.Job_Select(ctx, j => j.start_date < last_job.start_date);

    const now = Date.now();
    const twenty_yrs_ago = now - (ctx.Utils.MILLIS_YEAR * 20);
    const legacy_jobs = older_jobs.filter(j => j.start_date >= twenty_yrs_ago);

    return legacy_jobs;
  }

  /**
   * Selects career job records matching an optional filter, sorted descending by start_date.
   * @param {Context} ctx - Application context containing db.
   * @param {((job: CareerJobRecord) => boolean)} [where_fn] - Optional filter predicate function.
   * @returns {Promise<CareerJobRecord[]|null>} Array of career jobs sorted by start_date descending.
   */
  static async Job_Select(ctx, where_fn)
  {
    const jobs = await ctx.db.Select(Profile.job_table_name, where_fn);
    if (jobs)
    {
      jobs.sort((a, b) => -(a.start_date - b.start_date));
    }
    return jobs;
  }

  static async Job_Select_Active(ctx)
  {
    const active_profile = await Profile.Select_Active(ctx);
    const where = j => j.profile_id == active_profile.id;
    const order_by = (a, b) => -(a.start_date - b.start_date);
    const jobs = ctx.db.Select(Profile.job_table_name, where, order_by);

    return jobs;
  }

  /**
   * Selects recent career job records from the past 20 years.
   * @param {Context} ctx - Application context containing Utils and db.
   * @returns {Promise<CareerJobRecord[]>} Array of recent career job records.
   */
  static async Job_Select_Recent(ctx, where_fn)
  {
    const jobs = await Profile.Job_Select(ctx, where_fn);
    const now = Date.now();
    const twenty_yrs_ago = now - (ctx.Utils.MILLIS_YEAR * 25);
    const recent_jobs = jobs.filter(j => j.start_date >= twenty_yrs_ago);

    return recent_jobs;
  }

  /**
   * Selects a career job record by ID from the 'career' table.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - Career job ID.
   * @returns {Promise<CareerJobRecord|null>} The career record or null.
   */
  static Job_Select_By_Id(ctx, id)
  {
    return ctx.db.Select_By_Id(Profile.job_table_name, id);
  }

  /**
   * Saves or updates a career/job history record in the 'career' table.
   * @param {Context} ctx - Application context containing db.
   * @param {CareerJobRecord|Object} form_data - Career job form data.
   * @returns {Promise<boolean|number|string>} Result of the database save operation.
   */
  static async Job_Save(ctx, form_data)
  {
    let res_id = null;

    let profile_id = form_data.profile_id;
    if (!profile_id)
    {
      const active_profile = await ctx.Profile.Select_Active(ctx);
      profile_id = active_profile?.id;
    }

    if (profile_id)
    {
      const obj =
      {
        id: form_data.id,
        profile_id,
        company_name: form_data.company_name?.trim() || null,
        role_titles: form_data.role_titles?.trim() || null,
        work_type: form_data.work_type?.trim() || null,
        location: form_data.location?.trim() || null,
        summary: form_data.summary?.trim() || null,
        company_description: form_data.company_description?.trim() || null,
        tech: form_data.tech?.trim() || null,
        responsibilities: form_data.responsibilities?.trim() || null,
        projects: form_data.projects?.trim() || null,
        start_date: form_data.start_date || null,
        end_date: form_data.end_date || null
      };

      res_id = ctx.db.Save(Profile.job_table_name, obj);
    }

    return res_id;
  }

  /**
   * Deletes a career job record by ID from the 'career' table.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - The ID of the career record to delete.
   * @returns {Promise<boolean>} Whether the record was deleted.
   */
  static Job_Delete(ctx, id)
  {
    return ctx.db.Delete(Profile.job_table_name, [id]);
  }

  // education ================================================================

  /**
   * Selects all education records from the 'education' table, sorted by year ascending.
   * @param {Context} ctx - Application context containing db.
   * @returns {Promise<EducationRecord[]|null>} Sorted array of education records.
   */
  static async Edu_Select(ctx, where_fn)
  {
    const certificates = await ctx.db.Select(Profile.edu_table_name, where_fn);
    if (certificates)
    {
      certificates.sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0));
    }
    return certificates;
  }

  static async Edu_Select_Active(ctx)
  {
    const active_profile = await Profile.Select_Active(ctx);
    const where = c => c.profile_id == active_profile.id;
    const order_by = (a, b) => (Number(a.year) || 0) - (Number(b.year) || 0);
    const certificates = ctx.db.Select(Profile.edu_table_name, where, order_by);

    return certificates;
  }

  /**
   * Selects an education record by ID from the 'education' table.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - Education record ID.
   * @returns {Promise<EducationRecord|null>} The education record or null.
   */
  static Edu_Select_By_Id(ctx, id)
  {
    return ctx.db.Select_By_Id(Profile.edu_table_name, id);
  }

  /**
   * Saves or updates an education/certificate record in the 'education' table.
   * @param {Context} ctx - Application context containing db.
   * @param {EducationRecord|Object} form_data - Education form data.
   * @returns {Promise<boolean|number|string>} Result of the database save operation.
   */
  static async Edu_Save(ctx, form_data)
  {
    let res_id = null;

    let profile_id = form_data.profile_id;
    if (!profile_id)
    {
      const active_profile = await ctx.Profile.Select_Active(ctx);
      profile_id = active_profile?.id;
    }

    if (profile_id)
    {
      const obj =
      {
        id: form_data.id,
        profile_id,
        title: form_data.title?.trim() || null,
        institution: form_data.institution?.trim() || null,
        year: form_data.year || null,
      };

      res_id = ctx.db.Save(Profile.edu_table_name, obj);
    }

    return res_id;
  }

  /**
   * Deletes an education record by ID from the 'education' table.
   * @param {Context} ctx - Application context containing db.
   * @param {number|string} id - The ID of the education record to delete.
   * @returns {Promise<boolean>} Whether the record was deleted.
   */
  static Edu_Delete(ctx, id)
  {
    return ctx.db.Delete(Profile.edu_table_name, [id]);
  }
}

export default Profile;