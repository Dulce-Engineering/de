/**
 * Project record stored in the 'projects' IndexedDB table.
 * @typedef {Object} ProjectRecord
 * @property {number|string} [id] Unique identifier for the project entry.
 * @property {number|string} [profile_id] ID of the associated profile.
 * @property {string|null} [title] Project title or name.
 * @property {string|null} [url] Project website or repository URL.
 * @property {string|null} [description] Project description.
 * @property {string|null} [tech] Technologies used in the project.
 */

/**
 * Data access and management service for the 'projects' table in IndexedDB.
 */
class Project
{
  static table_name = "projects";

  /**
   * Saves or updates a project record in the 'projects' table, linked to a profile.
   * Falls back to the active profile ID if `form_data.profile_id` is not provided.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db and Profile.
   * @param {ProjectRecord|Object} form_data - Project form data.
   * @returns {Promise<number|string|null>} Saved record ID or null if no profile is available.
   */
  static async Save(ctx, form_data)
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
        url: form_data.url?.trim() || null,
        description: form_data.description?.trim() || null,
        tech: form_data.tech?.trim() || null,
      };

      res_id = await ctx.db.Save(Project.table_name, obj);
    }

    return res_id;
  }

  /**
   * Deletes a project record by ID from the 'projects' table.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {number|string} id - Project ID to delete.
   * @returns {Promise<boolean>} Whether the record was deleted.
   */
  static Delete(ctx, id)
  {
    return ctx.db.Delete(Project.table_name, [id]);
  }

  /**
   * Selects project records matching an optional filter and sort order.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {((project: ProjectRecord) => boolean)} [where_fn] - Optional filter predicate.
   * @param {((a: ProjectRecord, b: ProjectRecord) => number)} [order_by_fn] - Optional comparator.
   * @returns {Promise<ProjectRecord[]>} Matching project records.
   */
  static async Select(ctx, where_fn, order_by_fn)
  {
    const projects = await ctx.db.Select(Project.table_name, where_fn, order_by_fn);

    return projects;
  }

  /**
   * Selects all project records belonging to the currently active profile.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db and Profile.
   * @returns {Promise<ProjectRecord[]>} Project records for the active profile.
   */
  static async Select_Active(ctx)
  {
    const active_profile = await ctx.Profile.Select_Active(ctx);
    if (!active_profile) return [];

    const where = p => p.profile_id == active_profile.id;
    const projects = await ctx.db.Select(Project.table_name, where);

    return projects;
  }

  /**
   * Selects a single project record by ID.
   *
   * @param {import("./ctx.js").Context} ctx - Application context containing db.
   * @param {number|string} id - Project ID to select.
   * @returns {Promise<ProjectRecord|null>} The matching project record or null.
   */
  static Select_By_Id(ctx, id)
  {
    return ctx.db.Select_By_Id(Project.table_name, id);
  }
}

export default Project;
