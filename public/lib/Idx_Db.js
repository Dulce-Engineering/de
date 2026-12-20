class Idx_Db
{
  db = null;
  schema = null;
  read_only = false;

  Clear()
  {
    return Idx_Db.Clear(this.db, this.schema);
  }

  async Count(table_name)
  {
    let res = null;
    const table = Idx_Db.Get_Table(this.db, table_name);
    if (table)
    {
      const request = table.count();
      res = await Idx_Db.Get_Req_Res(request);
    }
    return res || 0;
  }

  Delete(table_name, ids)
  {
    return Idx_Db.Delete(this.db, table_name, ids);
  }

  Clear_Table(table_name)
  {
    return Idx_Db.Clear_Table(this.db, table_name);
  }

  Get_All(table_name)
  {
    return Idx_Db.Get_All(this.db, table_name);
  }

  Get_Table(table_name, is_readonly)
  {
    return Idx_Db.Get_Table(this.db, table_name, is_readonly);
  }

  Insert(table_name, item)
  {
    return Idx_Db.Insert(this.db, table_name, item);
  }

  Insert_If_New(table_name, data, fn)
  {
    return Idx_Db.Insert_If_New(this.db, table_name, data, fn);
  }

  Insert_Items(table_name, items)
  {
    return Idx_Db.Insert_Items(this.db, table_name, items);
  }

  Save(table_name, item)
  {
    return Idx_Db.Save(this, table_name, item);
  }

  Save_To_IndexedDB(db_data, schema)
  {
    return Idx_Db.Save_To_IndexedDB(this.db, db_data, schema);
  }

  async Select_First(table_name, where_fn, order_by_fn, limit, pre_fn)
  {
    let res = null;

    const items = await Idx_Db.Select(this.db, table_name, where_fn, order_by_fn, limit, pre_fn);
    if (items?.length > 0)
    {
      res = items[0];
    }

    return res;
  }

  Select(table_name, where_fn, order_by_fn, limit, pre_fn)
  {
    return Idx_Db.Select(this.db, table_name, where_fn, order_by_fn, limit, pre_fn);
  }

  Select_By_Id(table_name, id)
  {
    return Idx_Db.Select_By_Id(this.db, table_name, id);
  }

  Select_By_Ids(table_name, ids)
  {
    let res = null;
    
    if (!Utils.Is_Empty(ids))
    {

    }
  }

  Update(table_name, new_item)
  {
    return Idx_Db.Update(this.db, table_name, new_item);
  }

  // static ===================================================================

  static async Clear(db, schema)
  {
    const table_names = Object.keys(schema.stores);
    //const tx = db.transaction(table_names, "readwrite");

    for (const table_name of table_names) 
    {
      //tx.objectStore(table_name).clear();
      await Idx_Db.Clear_Table(db, table_name);
    }

    //return new Promise((resolve) => tx.oncomplete = resolve);
  }

  static async New(schema)
  {
    const promise = new Promise(On_Process);
    function On_Process(resolve, reject)
    {
      const request = indexedDB.open(schema.name, schema.version);
      request.onupgradeneeded = (e) => Idx_Db.On_Upgrade_Needed(e, schema);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }

    const res = new Idx_Db();
    res.schema = schema;
    res.db = await promise;

    return res;
  }

  static async Open_DB(ctx, schema)
  {
    const promise = new Promise(On_Process);
    function On_Process(resolve, reject)
    {
      const request = indexedDB.open(schema.name, schema.version);
      request.onupgradeneeded = (e) => Idx_Db.On_Upgrade_Needed(e, schema);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }
    ctx.db = await promise;

    return ctx.db;
  }

  static async Save_To_IndexedDB(db, db_data, schema)
  {
    for (const store_name in schema.stores)
    {
      await Idx_Db.Insert_Items(db, store_name, db_data[store_name]);
    }
  }

  static On_Upgrade_Needed(event, schema)
  {
    if (typeof schema.On_Upgrade_Needed === "function")
    {
      schema.On_Upgrade_Needed(event, schema, Idx_Db);
    }
    else
    {
      const db = event.target.result;
      const tx = event.target.transaction;

      switch (event.oldVersion) 
      {
        case 0:
          Idx_Db.Create_Tables(db, schema);
          break;

        case 5:
          Idx_Db.Create_Table(db, schema, "projects");

        case 6:
          Idx_Db.Set_Default_Profile_Id(db, tx);

        case 7:
          Idx_Db.Remove_Job_Profile_Id(db, tx);

        case 8:
          Idx_Db.Create_Table(db, schema, "filters");

        case 9:
          Idx_Db.Create_Table(db, schema, "ai_usage");

        case 10:
          Idx_Db.Set_Default_Profile_Id(db, tx, ["projects"]);
          break;
      }
    }
  }

  static Set_Default_Profile_Id(db, tx, tables = ["career", "education"])
  {
    if (!db.objectStoreNames.contains("profiles")) return;

    const profiles_store = tx.objectStore("profiles");
    const get_profiles_req = profiles_store.getAll();
    get_profiles_req.onsuccess = () =>
    {
      const profiles = get_profiles_req.result;
      if (profiles && profiles.length > 0)
      {
        const default_profile = profiles.find(p => p.active) || profiles[0];
        const default_profile_id = default_profile.id;
        for (const table_name of tables)
        {
          if (db.objectStoreNames.contains(table_name))
          {
            const store = tx.objectStore(table_name);
            const get_req = store.getAll();
            get_req.onsuccess = () =>
            {
              const items = get_req.result || [];
              for (const item of items)
              {
                if (item && (item.profile_id === undefined || item.profile_id === null))
                {
                  item.profile_id = default_profile_id;
                  store.put(item);
                }
              }
            };
          }
        }
      }
    };
  }

  static Remove_Job_Profile_Id(db, tx)
  {
    if (!db.objectStoreNames.contains("jobs")) return;

    const store = tx.objectStore("jobs");
    const get_req = store.getAll();
    get_req.onsuccess = () =>
    {
      const items = get_req.result || [];
      for (const item of items)
      {
        if (item && "profile_id" in item)
        {
          delete item.profile_id;
          store.put(item);
        }
      }
    };
  }

  static Create_Tables(db, schema)
  {
    for (const table_name in schema.stores)
    {
      Idx_Db.Create_Table(db, schema, table_name);
    }
  }

  static async Next_Id(db, table)
  {
    let next_id = null;
    if (table)
    {
      const data = await Idx_Db.Get_Req_Res(table.getAll());
      next_id = (data || []).reduce
        ((max, action) => Math.max(max, action.id || 0), 0) + 1;
    }
    return next_id;
  }

  static async Select(db, table_name, where_fn, order_by_fn, limit, pre_fn)
  {
    const all_items = await Idx_Db.Get_All(db, table_name, limit);

    let pre_items = all_items;
    if (pre_fn && all_items?.length > 0)
    {
      pre_items = [];
      for (const item of all_items)
      {
        const pre_item = await pre_fn(item);
        pre_items.push(pre_item);
      }
    }

    const filtered_items = where_fn ? pre_items.filter(where_fn) : pre_items;

    if (order_by_fn && filtered_items?.length > 0) filtered_items.sort(order_by_fn);

    return filtered_items;
  }

  static async Select_Ids(db, table_name, fn)
  {
    const items = await Idx_Db.Select(db, table_name, fn);
    const res = items.map(item => item.id);

    return res;
  }

  static Select_By_Id(db, table_name, id)
  {
    let res_promise = null;
    if (id)
    {
      const table = Idx_Db.Get_Table(db, table_name,);
      const request = table.get(id);
      res_promise = Idx_Db.Get_Req_Res(request);
    }

    return res_promise;
  }

  static Save(db, table_name, item)
  {
    let id = null;

    if (item.id)
    {
      id = Idx_Db.Update(db.db, table_name, item);
    }
    else
    {
      id = Idx_Db.Insert(db.db, table_name, item);
    }

    return id;
  }

  static async Insert(db, table_name, item)
  {
    const ids = await Idx_Db.Insert_Items(db, table_name, [item]);
    return ids[0];
  }

  static async Insert_Items(db, table_name, items)
  {
    let ids = null;

    if (items && items.length > 0)
    {
      ids = [];
      const table = Idx_Db.Get_Table(db, table_name, false);
      if (table)
      {
        for (const item of items)
        {
          if (item)
          {
            if (item.id == null || item.id == undefined)
              item.id = await Idx_Db.Next_Id(db, table);

            //await Idx_Db.Get_Req_Res(table.add(item));
            await Idx_Db.Add(db, table, item);
            
            ids.push(item.id);
          }
        }
      }
    }

    const res = ids != null && ids.length > 0 ? ids : null;
    return res;
  }

  static async Update(db, table_name, updated_item)
  {
    let id = null, item = updated_item;

    const existing_item = await Idx_Db.Select_By_Id(db, table_name, updated_item.id);
    if (existing_item)
    {
      item = { ...existing_item, ...updated_item };
    }
    id = Idx_Db.Put(db, table_name, item);

    return id;
  }

  static async Exists_By_Id(db, table_name, id)
  {
    const table = Idx_Db.Get_Table(db, table_name);
    const result = await Idx_Db.Get_Req_Res(table.getKey(id));
    return result != null;
  }

  static async Find_Id(db, table_name, fn)
  {
    const items = await Idx_Db.Get_All(db, table_name);
    const item = items.find(fn);

    return item == null || item == undefined ? null : item.id;
  }

  static async Exists(db, table_name, fn)
  {
    const items = await Idx_Db.Get_All(db, table_name);
    const exists = items.some(fn);

    return exists;
  }

  static async Insert_If_New(db, table_name, data, fn)
  {
    let res = null;

    const item_id = await Idx_Db.Find_Id(db, table_name, fn);
    if (item_id == null)
    {
      res = await Idx_Db.Insert(db, table_name, data);
    }
    else
    {
      res = item_id;
    }

    return res;
  }

  static Get_Req_Res(request)
  {
    const res_promise = new Promise((resolve, reject) =>
    {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => Idx_Db.On_Db_Error(request, reject);
    });

    return res_promise;
  }

  static On_Db_Error(request, reject_fn)
  {
    console.error("IndexedDB error:", request.error);
    reject_fn(request.error);
  }

  static Get_Table(db, table_name, is_readonly = true)
  {
    const read_type = is_readonly ? "readonly" : "readwrite";

    let tx = null;
    try { tx = db.transaction([table_name], read_type); }
    catch (err)
    {
      console.warn(err);
      tx = null;
    }

    const store = tx ? tx.objectStore(table_name) : null;
    return store;
  }

  static Get_All(db, table_name, limit)
  {
    let res = null;
    const table = Idx_Db.Get_Table(db, table_name);
    if (table)
    {
      const request = table.getAll(null, limit);
      res = Idx_Db.Get_Req_Res(request);
    }
    return res;
  }

  // write ====================================================================

  static Create_Table(idxdb, schema, table_name)
  {
    if (!idxdb.objectStoreNames.contains(table_name))
    {
      const table_schema = schema.stores[table_name];
      const options = 
      { 
        keyPath: table_schema.keyPath, 
        autoIncrement: table_schema.autoIncrement 
      };
      idxdb.createObjectStore(table_name, options);
    }
  }

  static async Clear_Table(idxdb, table_name)
  {
    let res = null;

    if (!idxdb.read_only)
    {
      const table = Idx_Db.Get_Table(idxdb, table_name, false);
      res = table ? Idx_Db.Get_Req_Res(table.clear()) : null;
    }
    else
    {
      console.log("Idx_Db.Clear_Table()");
    }

    return res;
  }

  static Add(idxdb, table, item)
  {
    let res = null;

    if (!idxdb.read_only)
    {
      //const table = Idx_Db.Get_Table(db, table_name, false);
      const request = table.add(item);
      res = Idx_Db.Get_Req_Res(request);
    }
    else
    {
      console.log("Idx_Db.Add(): item =", item);
    }

    return res;
  }

  static Put(idxdb, table_name, item)
  {
    let res = null;

    if (!idxdb.read_only)
    {
      const table = Idx_Db.Get_Table(idxdb, table_name, false);
      const request = table.put(item);
      res = Idx_Db.Get_Req_Res(request);
    }
    else
    {
      console.log("Idx_Db.Put(): table_name, item =", table_name, item);
    }

    return res;
  }

  static async Delete(idxdb, table_name, ids)
  {
    let res = null;

    if (!idxdb.read_only && ids?.length > 0)
    {
      const table = Idx_Db.Get_Table(idxdb, table_name, false);
      const req_res = [];
      for (const id of ids) 
      {
        req_res.push(Idx_Db.Get_Req_Res(table.delete(id)));
      }
      res = Promise.all(req_res);
    }
    else if (idxdb.read_only)
    {
      console.log("Idx_Db.Delete(): table_name, ids =", table_name, ids);
    }

    return res;
  }
}

export default Idx_Db;