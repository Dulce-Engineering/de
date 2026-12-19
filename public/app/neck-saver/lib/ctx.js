/**
 * NeckSaverCtx manages lightweight local state persistence (selected month, movie filter)
 * in LocalStorage for the Neck Saver PWA.
 */
class NeckSaverCtx
{
  static STORAGE_KEY = "neck_saver_ctx_v1";

  /**
   * Loads saved user preferences from storage.
   * @param {Storage} [storage_obj] - Optional Storage implementation for testing.
   * @returns {{selected_month: string, selected_movie_id: string}} Persisted state object.
   */
  static Load(storage_obj)
  {
    const store = storage_obj || (typeof localStorage !== "undefined" ? localStorage : null);
    let res =
    {
      selected_month: "",
      selected_movie_id: "all"
    };

    if (store)
    {
      try
      {
        const raw = store.getItem(NeckSaverCtx.STORAGE_KEY);
        if (raw)
        {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object")
          {
            res =
            {
              selected_month: typeof parsed.selected_month === "string" ? parsed.selected_month : "",
              selected_movie_id: typeof parsed.selected_movie_id === "string" ? parsed.selected_movie_id : "all"
            };
          }
        }
      }
      catch
      {
        // Keep defaults if storage contains malformed JSON
      }
    }

    return res;
  }

  /**
   * Saves user preferences to storage.
   * @param {{selected_month?: string, selected_movie_id?: string}} partial_state - Fields to merge and save.
   * @param {Storage} [storage_obj] - Optional Storage implementation for testing.
   * @returns {{selected_month: string, selected_movie_id: string}} Updated state object.
   */
  static Save(partial_state, storage_obj)
  {
    const store = storage_obj || (typeof localStorage !== "undefined" ? localStorage : null);
    const current = NeckSaverCtx.Load(store);
    const next_state =
    {
      selected_month: typeof partial_state?.selected_month === "string"
        ? partial_state.selected_month
        : current.selected_month,
      selected_movie_id: typeof partial_state?.selected_movie_id === "string"
        ? partial_state.selected_movie_id
        : current.selected_movie_id
    };

    if (store)
    {
      try
      {
        store.setItem(NeckSaverCtx.STORAGE_KEY, JSON.stringify(next_state));
      }
      catch
      {
        // Ignore storage quota errors
      }
    }

    return next_state;
  }

  /**
   * Clears saved preferences from storage.
   * @param {Storage} [storage_obj] - Optional Storage implementation for testing.
   */
  static Clear(storage_obj)
  {
    const store = storage_obj || (typeof localStorage !== "undefined" ? localStorage : null);
    if (store)
    {
      store.removeItem(NeckSaverCtx.STORAGE_KEY);
    }
  }
}

export default NeckSaverCtx;
