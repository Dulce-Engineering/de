import ImaxScraper from './ImaxScraper.js';

class Server
{
  static New_Express(express, cors, RPC_Buddy)
  {
    const app = express();
    app.use(cors());

    Server.Register_Imax_Routes(app);

    const rpc_buddy = new RPC_Buddy
    (
      app,
      '/rpc-server',
      '/rpc-client',
      [
        Server
      ],
      [
        { name: "Server.Status" }
        /*{ name: "Party.Select_By_Id", inject: [db] },
        { name: "Party.Select", on_auth_fn, inject: [db, Get_Uid] },
        { name: "Party.Select_All", on_auth_fn: is_staff, inject: [Get_Ctx] },
        { name: "Party.Select_Attendee_Totals", on_auth_fn, inject: [Get_Ctx] },
        { name: "Party.Save", on_auth_fn, inject: [Get_Ctx] },
        { name: "Party.Delete", on_auth_fn, inject: [db, fb_auth, Get_Uid, RSVP, Admin] },
        { name: "Party.Close", on_auth_fn, inject: [Get_Ctx] },
        { name: "Party.Calc_Totals", on_auth_fn, inject: [Get_Ctx] },
        { name: "Party.Force_Close", on_auth_fn: is_staff, inject: [Get_Ctx] },
        { name: "Party.Invite_Link", on_auth_fn, inject: [Get_Ctx] },*/
      ],
      RPC_Buddy.Express
    );
    rpc_buddy.client_cache_control = "max-age=2592000"; // 30 days
    
    return app;
  }

  /**
   * Registers HTTP endpoints for scraping Event Cinemas IMAX Sydney sessions and seating maps.
   * @param {import('express').Express} app - Express application instance.
   */
  static Register_Imax_Routes(app)
  {
    app.get('/api/imax/month', async (req, res) =>
    {
      try
      {
        const month_str = typeof req.query.month === 'string' ? req.query.month : null;
        const cinema_slug = typeof req.query.cinema === 'string' ? req.query.cinema : undefined;
        const force_refresh = req.query.refresh === '1' || req.query.refresh === 'true';
        const data = await ImaxScraper.Fetch_Month_Sessions(month_str, cinema_slug, force_refresh);
        res.json({ ok: true, data });
      }
      catch (err)
      {
        res.status(502).json({ ok: false, error: err.message || 'Failed to scrape month sessions' });
      }
    });

    app.get('/api/imax/sessions', async (req, res) =>
    {
      try
      {
        const date_str = typeof req.query.date === 'string' ? req.query.date : null;
        const cinema_slug = typeof req.query.cinema === 'string' ? req.query.cinema : undefined;
        const force_refresh = req.query.refresh === '1' || req.query.refresh === 'true';
        const data = await ImaxScraper.Fetch_Sessions(date_str, cinema_slug, force_refresh);
        res.json({ ok: true, data });
      }
      catch (err)
      {
        res.status(502).json({ ok: false, error: err.message || 'Failed to scrape sessions' });
      }
    });

    app.get('/api/imax/seating', async (req, res) =>
    {
      try
      {
        const raw_id = typeof req.query.sessionId === 'string' ? req.query.sessionId : '';
        const force_refresh = req.query.refresh === '1' || req.query.refresh === 'true';
        const data = await ImaxScraper.Fetch_Seating(raw_id, force_refresh);
        res.json({ ok: true, data });
      }
      catch (err)
      {
        res.status(502).json({ ok: false, error: err.message || 'Failed to scrape seating' });
      }
    });

    app.get('/api/imax/day', async (req, res) =>
    {
      try
      {
        const date_str = typeof req.query.date === 'string' ? req.query.date : null;
        const cinema_slug = typeof req.query.cinema === 'string' ? req.query.cinema : undefined;
        const force_refresh = req.query.refresh === '1' || req.query.refresh === 'true';
        const data = await ImaxScraper.Fetch_Day_With_Seating(date_str, cinema_slug, force_refresh);
        res.json({ ok: true, data });
      }
      catch (err)
      {
        res.status(502).json({ ok: false, error: err.message || 'Failed to scrape day sessions and seating' });
      }
    });
  }

  static New_Ctx(firebase)
  {
    firebase.initializeApp();
    //const fb_auth = firebase.auth();
    //const fb_db = firebase.firestore();
    //fb_db.settings({ ignoreUndefinedProperties: true });
    //const db = new Db_Firestore(fb_db);
  }  

  static Status()
  {
    return "ok";
  }
}

export default Server;
