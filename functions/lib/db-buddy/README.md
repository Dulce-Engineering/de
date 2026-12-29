# db-buddy

Database abstraction library vendored into `functions/lib/db-buddy/` as native ES Modules.

## Adapters

- `Db_Firestore.js` — Cloud Firestore adapter (`firebase-admin` Firestore instance).
- `Db_Realtime.js` — Firebase Realtime Database adapter.
- `Db_Buddy.js` — Abstract SQL base adapter.
- `Db_Postgresql.js` — PostgreSQL adapter (requires optional `pg` package if used).
- `Db_Sqlite.js` — SQLite adapter (requires optional `sqlite3` package if used).
- `../Utils.js` — Shared backend utility library (`functions/lib/Utils.js`).

## Examples

### Firestore

```javascript
import Db_Firestore from "../../lib/db-buddy/Db_Firestore.js";

const db = new Db_Firestore(fb_app.firestore());
const rows = await db.Select("feedback");
const id = await db.Save(record, "feedback");
```

### SQL (`Db_Sqlite` / `Db_Postgresql`)

```javascript
const ages = await db.Select_Values("select age from person");
// ages = [35, 40, 30]

const name = await db.Select_Value("select name from person where id=?", [2]);
// name = "Noodles Romanoff"

const row = await db.Select_Row("select * from person where age=?", [40]);
// row = { id: 2, name: "Noodles Romanoff", age: 40, dob: "1981-01-01", height: 1.2 }

const rows = await db.Select_Rows("select * from person where age>?", [30]);
```
