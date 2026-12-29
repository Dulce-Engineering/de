/**
 * @file Db_Sqlite.js — SQLite adapter for `Db_Buddy`.
 *
 * Requires the optional `sqlite3` package to be installed before importing or instantiating.
 *
 * @module functions/lib/db-buddy/Db_Sqlite
 */

import sqlite3 from 'sqlite3';
import Db_Buddy from './Db_Buddy.js';

class Db_Sqlite extends Db_Buddy
{
  constructor(config)
  {
    super();
    this.client = new sqlite3.Database(config.filename, config.model);
  }

  Get_Row_Count(dbRes)
  {
    return dbRes.length;
  }

  Get_Rows(dbRes)
  {
    return dbRes;
  }

  Build_Param_Placeholders(name)
  {
    return "?";
  }

  Run(sql, params)
  {
    this.lastQuery = { sql, params };

    const bound_executor = Executor.bind(this);
    const promise = new Promise(bound_executor);
    function Executor(resolve, reject)
    {
      this.client.run(sql, params, On_Run);
      function On_Run(err)
      {
        if (err)
        {
          reject(err);
        }
        else
        {
          resolve([{ id: this.lastID }]);
        }
      }
    }

    return promise;
  }

  Exec(sql, params)
  {
    this.lastQuery = { sql, params };

    const bound_executor = Executor.bind(this);
    const promise = new Promise(bound_executor);
    function Executor(resolve, reject)
    {
      this.client.exec(sql, On_Exec);
      function On_Exec(err)
      {
        if (err)
        {
          reject(err);
        }
        else
        {
          resolve(true);
        }
      }
    }

    return promise;
  }

  Query(sql, params)
  {
    this.lastQuery = { sql, params };

    const bound_executor = Executor.bind(this);
    const promise = new Promise(bound_executor);
    function Executor(resolve, reject)
    {
      this.client.all(sql, params, On_All);
      function On_All(err, rows)
      {
        if (err)
        {
          reject(err);
        }
        else
        {
          resolve(rows);
        }
      }
    }

    return promise;
  }
}

export default Db_Sqlite;
