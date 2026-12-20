// Public, explicitly published directory and result lookup only.
window.CampusSheets = {
  async request(action, fields = {}) {
    const base = window.CAMPUS_SHEET_URL;
    if (!base) throw new Error("Sheet connection is not configured");
    const url = new URL(base);
    url.searchParams.set("action", action);
    for (const [key, value] of Object.entries(fields)) url.searchParams.set(key, value);
    const response = await fetch(url, {cache:"no-store", redirect:"follow"});
    if (!response.ok) throw new Error("Sheet request failed");
    const data = await response.json();
    if (!data.ok) throw new Error(data.error || "Sheet request failed");
    return data.rows || [];
  }
};
