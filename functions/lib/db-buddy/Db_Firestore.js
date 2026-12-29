/**
 * @file Db_Firestore.js — Consolidated Cloud Firestore adapter for `db-buddy`.
 *
 * Combines the extended query, pagination, join, and sorting helpers from `db-buddy`
 * with class-instance serialization (`To_Obj`/`To_Db_Obj`), `Insert_Rows`, batch
 * transaction commits, and ID-returning `Save`/`Insert`/`Update` semantics used by
 * the CMS and Dashboard backends.
 *
 * @module functions/lib/db-buddy/Db_Firestore
 */

import Utils from "../Utils.js";

/**
 * Cloud Firestore database abstraction class.
 *
 * @class Db_Firestore
 * @property {Object|null} fb_db - Underlying Firestore client instance.
 * @property {Error|null} error - Most recent database error.
 * @property {Object|null} batch - Active WriteBatch started via `Start_Transaction()`.
 */
class Db_Firestore
{
  /**
   * Creates a `Db_Firestore` wrapper around an initialized Firestore instance.
   *
   * @param {Object} [fb_db] - Firestore instance (e.g. `firebase.firestore()`).
   */
  constructor(fb_db)
  {
    this.fb_db = fb_db || null;
    this.error = null;
    this.batch = null;
  }

  get db()
  {
    return this.fb_db;
  }

  get last_error()
  {
    return this.error;
  }

  set last_error(e)
  {
    this.error = e;
    console.error(e);
  }

  // select =======================================================================================
  // where: [{field, op, value}]

  async Select_Value(table_name, field_name, where)
  {
    let res = null;

    const obj = await this.Select_Row(table_name, where);
    if (obj)
    {
      res = obj[field_name];
    }

    return res;
  }

  async Select_Value_By_Id(id, table_name, field_name)
  {
    let res = null;

    const obj = await this.Select_Row_By_Id(id, table_name);
    if (obj)
    {
      res = obj[field_name];
    }

    return res;
  }

  async Select_Obj(table_name, class_type, where)
  {
    let res = null;

    const obj = await this.Select_Row(table_name, where);
    if (obj)
    {
      res = await this.To_Class(obj, class_type);
    }

    return res;
  }

  async Select_Objs_By_Ids(ids, table_name, class_type)
  {
    let objs = null;

    if (!Db_Firestore.Is_Empty(ids))
    {
      objs = [];
      for (const id of ids)
      {
        const obj = await this.Select_Obj_By_Id(id, table_name, class_type);
        objs.push(obj);
      }
    }

    return objs;
  }

  async Select_Obj_By_Id(id, table_name, class_type)
  {
    let res = null;

    const obj = await this.Select_Row_By_Id(id, table_name);
    if (obj)
    {
      res = await this.To_Class(obj, class_type);
    }

    return res;
  }

  async Select_Objs(table_name, class_type, where, order_by, page)
  {
    let res = null;

    const objs = await this.Select(table_name, where, order_by, page);
    if (!Db_Firestore.Is_Empty(objs))
    {
      res = [];
      for (const obj of objs)
      {
        const class_obj = await this.To_Class(obj, class_type);
        res.push(class_obj);
      }
    }

    return res;
  }

  async Select_Row(table_name, where)
  {
    let obj = null;

    const query_res = await this.Select_Query(table_name, where, 1);
    if (!query_res.empty)
    {
      const row = query_res.docs[0];
      obj = row.data();
      obj.id = row.id;
    }

    return obj;
  }

  async Select_Row_By_Id(id, table_name)
  {
    let obj = null;

    if (id)
    {
      const table = this.db.collection(table_name);
      const query = table.doc(id);
      const query_res = await query.get();
      if (query_res.exists)
      {
        obj = query_res.data();
        obj.id = query_res.id;
      }
    }

    return obj;
  }

  async Select_Values(field_name, table_name, where, order_by)
  {
    let res = null;

    const objs = await this.Select(table_name, where, order_by);
    if (!Db_Firestore.Is_Empty(objs))
    {
      res = [];
      for (const obj of objs)
      {
        res.push(obj[field_name]);
      }
    }

    return res;
  }

  /**
   * Selects documents from a specified Firestore collection based on provided criteria.
   *
   * @param {string} table_name - Name of the Firestore collection to query.
   * @param {Array<Object>} [where] - Filter conditions (`{ field, op, value }`).
   * @param {Array<Object>} [order_by] - Sort clauses (`{ field, dir }`).
   * @param {Object} [page] - Pagination options (`{ limit, start_at, offset }`).
   * @returns {Promise<Array<Object>|null>} Array of document objects (each including `id`), or `null` if empty.
   * @throws {Error} Throws if the underlying Firestore query fails.
   */
  async Select(table_name, where, order_by, page)
  {
    let res = null;

    const query_res = await this.Select_Query(
      table_name,
      where,
      page?.limit,
      order_by,
      page?.start_at,
      page?.offset
    );
    if (query_res && !query_res.empty)
    {
      res = [];
      for (const row of query_res.docs)
      {
        const obj = row.data();
        obj.id = row.id;
        res.push(obj);
      }
    }

    return res;
  }

  /**
   * Constructs and executes a Firestore query.
   *
   * @param {string} table_name - Name of the Firestore collection to query.
   * @param {Array<Object>} [where] - Filter conditions (`{ field, op, value }`).
   * @param {number} [limit] - Maximum number of documents to return.
   * @param {Array<Object>} [order_by] - Sort clauses (`{ field, dir }`).
   * @param {Object} [start_at] - DocumentSnapshot or field value cursor for `startAt`.
   * @param {number|null} [offset=null] - Number of documents to skip.
   * @returns {Promise<Object>} QuerySnapshot result.
   * @throws {Error} Throws if the underlying Firestore query fails.
   */
  async Select_Query(table_name, where, limit, order_by, start_at, offset = null)
  {
    let query_res = null;

    const table = this.db.collection(table_name);
    let query = this.Add_Where(table, where);
    query = this.Add_Order_By(query, order_by);
    query = (limit != null && limit != undefined) ? query.limit(limit) : query;
    query = (start_at != null && start_at != undefined) ? query.startAt(start_at) : query;
    query = (offset != null && offset > 0) ? query.offset(offset) : query;

    try
    {
      query_res = await query.get();
    }
    catch (e)
    {
      this.last_error = e;
      throw e;
    }

    return query_res;
  }

  async Select_All(table_name)
  {
    const table = this.db.collection(table_name);
    const query_res = await table.get();
    const data = query_res.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return data;
  }

  async Select_Ids(table_name)
  {
    const table = this.db.collection(table_name);
    const query_res = await table.get();
    const data = query_res.docs.map(doc => doc.id);

    return data;
  }

  // save, insert, update =========================================================================

  /**
   * Saves a plain object or model class instance to a Firestore collection.
   * Updates the document when `class_obj.id` is set; otherwise inserts a new document.
   *
   * @param {Object} class_obj - Object or class instance to persist.
   * @param {string} table_name - Name of the Firestore collection.
   * @returns {Promise<string|null>} Document ID on success, or `null` on failure.
   */
  async Save(class_obj, table_name)
  {
    let res = null;

    if (class_obj.id)
    {
      res = await this.Update(class_obj, table_name);
    }
    else
    {
      res = await this.Insert(class_obj, table_name);
    }

    return res;
  }

  /**
   * Serializes and inserts an object or class instance into a Firestore collection,
   * assigning the generated document ID to `class_obj.id`.
   *
   * @param {Object} class_obj - Object or class instance to insert.
   * @param {string} table_name - Name of the Firestore collection.
   * @returns {Promise<string|null>} Generated document ID on success, or `null` on failure.
   */
  async Insert(class_obj, table_name)
  {
    let res = null;

    const obj = this.To_Obj(class_obj);
    delete obj.id;
    const id = await this.Insert_Row(obj, table_name);
    if (id)
    {
      class_obj.id = id;
      res = id;
    }

    return res;
  }

  /**
   * Inserts a single plain data object into a Firestore collection.
   *
   * @param {Object} data - Plain data object to insert (without an `id` property).
   * @param {string} table_name - Name of the Firestore collection.
   * @returns {Promise<string|null>} Generated document ID, or `null` on failure.
   */
  async Insert_Row(data, table_name)
  {
    let res = null;

    if (data && table_name)
    {
      const table = this.db.collection(table_name);
      try
      {
        const doc_ref = await table.add(data);
        res = doc_ref.id;
      }
      catch (e)
      {
        this.last_error = e;
      }
    }

    return res;
  }

  /**
   * Inserts multiple rows into a Firestore collection.
   *
   * @param {Array<Object>} rows - Array of plain objects or class instances to insert.
   * @param {string} table_name - Name of the Firestore collection.
   * @param {boolean} [attach_id=false] - If true, sets `row.id` on each inserted source item.
   * @returns {Promise<Array<string>|null>} Array of generated document IDs, or `null` if `rows` is empty.
   */
  async Insert_Rows(rows, table_name, attach_id = false)
  {
    let res = null;

    if (!Utils.isEmpty(rows) && table_name)
    {
      res = [];
      const table = this.db.collection(table_name);
      try
      {
        for (const row of rows)
        {
          const obj = this.To_Obj(row);
          delete obj.id;
          const doc_ref = await table.add(obj);
          if (attach_id)
          {
            row.id = doc_ref.id;
          }
          res.push(doc_ref.id);
        }
      }
      catch (e)
      {
        this.last_error = e;
      }
    }

    return res;
  }

  /**
   * Serializes and updates an existing document in a Firestore collection using `class_obj.id`.
   *
   * @param {Object} class_obj - Object or class instance containing an `id` property.
   * @param {string} table_name - Name of the Firestore collection.
   * @param {boolean} [merge=false] - If true, merges fields; if false, overwrites the document.
   * @returns {Promise<string|null>} Document ID on success, or `null` on failure.
   */
  async Update(class_obj, table_name, merge = false)
  {
    let res = null;

    const obj = this.To_Obj(class_obj);
    const id = obj.id;
    delete obj.id;

    res = await this.Update_Row(id, obj, table_name, merge);

    return res;
  }

  /**
   * Writes a plain data object to a specific Firestore document ID.
   *
   * @param {string} id - Document ID to update.
   * @param {Object} obj - Plain data object to write.
   * @param {string} table_name - Name of the Firestore collection.
   * @param {boolean} [merge=true] - If true, merges into existing document; if false, overwrites.
   * @returns {Promise<string|null>} Document ID on success, or `null` on failure.
   */
  async Update_Row(id, obj, table_name, merge = true)
  {
    let res = null;

    if (id && obj && table_name)
    {
      const table = this.db.collection(table_name);
      try
      {
        if (merge)
        {
          await table.doc(id).set(obj, { merge: true });
        }
        else
        {
          await table.doc(id).set(obj);
        }
        res = id;
      }
      catch (e)
      {
        this.last_error = e;
        console.error("Db_Firestore.Update_Row(): Unable to update data.", e);
      }
    }

    return res;
  }

  // delete =======================================================================================

  Delete(table_name, id)
  {
    return this.Delete_Ids(table_name, [id]);
  }

  async Delete_Ids(table_name, ids)
  {
    let res = true;

    const table = this.db.collection(table_name);
    try
    {
      for (const id of ids)
      {
        await table.doc(id).delete();
      }
    }
    catch (e)
    {
      this.last_error = e;
      res = false;
    }

    return res;
  }

  async Delete_Objs(table_name, objs)
  {
    let res = true;

    if (!Utils.isEmpty(objs))
    {
      const ids = objs.map(o => o.id);
      res = await this.Delete_Ids(table_name, ids);
    }

    return res;
  }

  async Delete_Where(table_name, where)
  {
    let res = true;

    const rows = await this.Select(table_name, where);
    const table = this.db.collection(table_name);
    try
    {
      if (!Utils.isEmpty(rows))
      {
        for (const row of rows)
        {
          await table.doc(row.id).delete();
        }
      }
      else
      {
        res = false;
      }
    }
    catch (e)
    {
      this.last_error = e;
      res = false;
    }

    return res;
  }

  // where, order by ==============================================================================

  /**
   * Sorts an array of objects in-memory based on one or more fields.
   *
   * @param {Array<Object>} data - Array of objects to sort.
   * @param {Array<{field: string, dir: 'asc'|'desc'}>} order_bys - Sort specifications.
   * @returns {Array<Object>} Sorted array.
   */
  Order_By(data, order_bys)
  {
    let res = data;

    if (!Db_Firestore.Is_Empty(data) && !Db_Firestore.Is_Empty(order_bys))
    {
      res = data.sort((a, b) => Compare(a, b, 0));

      function Compare(a, b, idx)
      {
        let cmp_res = 0;

        if (idx < order_bys.length)
        {
          const order_by = order_bys[idx];
          const compare_dir = order_by.dir == "asc" ? 1 : -1;
          const value_a = a[order_by.field];
          const value_b = b[order_by.field];

          if (value_a == null || value_a == undefined) cmp_res = compare_dir;
          else if (value_b == null || value_b == undefined) cmp_res = -compare_dir;
          else if (typeof value_a === "string" && typeof value_b === "string")
          {
            const cmp = value_a.localeCompare(
              value_b,
              undefined,
              { sensitivity: "base", numeric: true }
            );
            if (cmp !== 0) cmp_res = cmp * compare_dir;
            else cmp_res = Compare(a, b, idx + 1);
          }
          else if (value_a > value_b) cmp_res = compare_dir;
          else if (value_a < value_b) cmp_res = -compare_dir;
          else cmp_res = Compare(a, b, idx + 1);
        }

        return cmp_res;
      }
    }

    return res;
  }

  /**
   * Adds `orderBy` clauses to a Firestore query.
   *
   * @param {Object} query - Firestore query object.
   * @param {Array<{field: string, dir: 'asc'|'desc'}>} order_bys - Sort specifications.
   * @returns {Object} Query with `orderBy` clauses applied.
   */
  Add_Order_By(query, order_bys)
  {
    if (!Utils.isEmpty(order_bys))
    {
      for (const order_by of order_bys)
      {
        query = query.orderBy(order_by.field, order_by.dir);
      }
    }

    return query;
  }

  Where(data, wheres)
  {
    let res = data;

    if (!Db_Firestore.Is_Empty(data) && !Db_Firestore.Is_Empty(wheres))
    {
      for (const where of wheres)
      {
        if (where.op == "array-contains")
        {
          res = res.filter(o => this.Get_Field_Value(o, where, []).includes(where.value));
        }
        if (where.op == "contains")
        {
          res = res.filter(o => this.Get_Field_Value(o, where, "").includes(where.value));
        }
        if (where.op == "==")
        {
          res = res.filter(o => this.Get_Field_Value(o, where) == where.value);
        }
        if (where.op == ">=")
        {
          res = res.filter(o => this.Get_Field_Value(o, where) >= where.value);
        }
        if (where.op == "filter-fn")
        {
          res = res.filter(o => this.Get_Field_Value(o, where));
        }
      }
    }

    return res;
  }

  Get_Field_Value(obj, where, def_value)
  {
    let value = null;

    if (obj && where)
    {
      if (where.field_fn)
      {
        value = where.field_fn(obj);
      }
      else if (where.field)
      {
        value = obj[where.field];
      }
    }

    return value || def_value;
  }

  /**
   * Applies `where` filters to a Firestore query.
   *
   * @param {Object} table - Firestore collection or query reference.
   * @param {Array<{field: string, op: string, value: *}>} where_filters - Filter conditions.
   * @returns {Object} Query with `where` clauses applied.
   */
  Add_Where(table, where_filters)
  {
    if (!Utils.isEmpty(where_filters))
    {
      for (const filter of where_filters)
      {
        table = table.where(filter.field, filter.op, filter.value);
      }
    }

    return table;
  }

  /**
   * Maps user sort codes (`[{ code, dir }]`) to Firestore/in-memory field sort clauses (`[{ field, dir }]`).
   *
   * @param {Array<{code: string, dir: string}>} order_codes - User sort selections.
   * @param {Array<{code: string, field: string}>} order_bys - Allowed sort definitions.
   * @returns {Array<{field: string, dir: string}>|null} Mapped sort clauses or null.
   */
  To_Db_Order_By(order_codes, order_bys)
  {
    let db_order_bys = null;

    if (!Utils.isEmpty(order_codes) && !Utils.isEmpty(order_bys))
    {
      db_order_bys = [];

      for (const value of order_codes)
      {
        const order_code = value.code;
        const order_dir = value.dir == "desc" ? "desc" : "asc";

        const order_by = order_bys.find(o => o.code == order_code);
        if (order_by)
        {
          const db_order_by = { field: order_by.field, dir: order_dir };
          db_order_bys.push(db_order_by);
        }
      }
    }

    return db_order_bys;
  }

  To_Db_Where(values, conditions, extra_filters)
  {
    const db_where = [];

    if (!Utils.isEmpty(values))
    {
      for (const value_name in values)
      {
        const condition = conditions.find(c => c.code == value_name);
        if (condition)
        {
          let value = values[value_name];
          if (value || (condition.use_null && value == null))
          {
            value = condition.map_fn ? condition.map_fn(value) : value;

            const filter =
            {
              field: condition.field,
              field_fn: condition.field_fn,
              op: condition.op,
              value
            };
            db_where.push(filter);
          }
        }
      }
    }

    if (!Utils.isEmpty(extra_filters))
    {
      db_where.push(...extra_filters);
    }

    return Utils.nullIfEmpty(db_where);
  }

  Left_Join(objs_a, objs_b, where, select)
  {
    const res = [];

    if (objs_a && objs_b && where)
    {
      for (const obj_a of objs_a)
      {
        for (const obj_b of objs_b)
        {
          if (where(obj_a, obj_b))
          {
            res.push(obj_a);
            if (select)
            {
              select(obj_a, obj_b);
            }
          }
        }
      }
    }

    return res.length > 0 ? res : null;
  }

  Where_Order_By(items, user_filters, user_sorts, filter_codes, sort_codes)
  {
    let res_items = items;

    const where = this.To_Db_Where(user_filters, filter_codes);
    res_items = this.Where(res_items, where);

    const order_by = this.To_Db_Order_By(user_sorts, sort_codes);
    res_items = this.Order_By(res_items, order_by);

    return res_items;
  }

  // misc =========================================================================================

  /**
   * Starts a Firestore write batch and stores it on `this.batch`.
   *
   * @returns {Object} Firestore `WriteBatch` instance.
   */
  Start_Transaction()
  {
    this.batch = this.db.batch();
    return this.batch;
  }

  /**
   * Commits the provided Firestore `WriteBatch`, or the active batch created by `Start_Transaction()`.
   *
   * @param {Object} [batch] - Optional `WriteBatch` instance to commit.
   * @returns {Promise<Array<Object>|null>} Commit write results, or `null` if no batch is active.
   */
  async Commit(batch)
  {
    let res = null;
    const target_batch = batch || this.batch;

    if (target_batch)
    {
      res = await target_batch.commit();
      if (target_batch === this.batch)
      {
        this.batch = null;
      }
    }

    return res;
  }

  async Count(table_name, where)
  {
    let count = 0;

    const table = this.db.collection(table_name);
    const query = this.Add_Where(table, where);

    try
    {
      const query_res = await query.count().get();
      count = query_res.data().count;
    }
    catch (e)
    {
      this.last_error = e;
      throw e;
    }

    return count;
  }

  async Exists(table_name, id)
  {
    const table = this.db.collection(table_name);
    const query = table.doc(id);
    const query_res = await query.get();
    const res = query_res.exists;

    return res;
  }

  To_Obj(class_obj)
  {
    return class_obj.To_Db_Obj ? class_obj.To_Db_Obj(class_obj) : Utils.To_Obj(class_obj);
  }

  To_Class(db_obj, class_type)
  {
    let class_obj = null;

    if (class_type.To_Class_Obj)
    {
      class_obj = class_type.To_Class_Obj(db_obj);
    }
    else
    {
      class_obj = new class_type(db_obj);
    }

    return class_obj;
  }

  static Is_Empty(items)
  {
    let res = false;

    if (items == null || items == undefined)
    {
      res = true;
    }
    else if (Array.isArray(items))
    {
      if (items.length == 0)
      {
        res = true;
      }
    }
    else if (typeof items == "string")
    {
      const str = items.trim();
      if (str.length == 0 || str == "")
      {
        res = true;
      }
    }
    else if (items.length == 0)
    {
      res = true;
    }

    return res;
  }

  static async To_JSON(db, table_name)
  {
    return db.Select(table_name);
  }
}

export default Db_Firestore;
