
import OAuth2APIClient from "../oauth2/OAuth2APIClient";

const NASA_GCN_EVENTS_URL = "/api/v1/nasa-gcn/events";

const NasaGcnService = {
  async getEvents({
    page = 0,
    size = 20,
    sort = "alertDatetime,desc",
    eventName = "",
    alertType = "",
  } = {}) {
    const params = {
      page,
      size,
      sort,
    };

    if (eventName.trim()) {
      params.eventName = eventName.trim();
    }

    if (alertType.trim()) {
      params.alertType = alertType.trim();
    }

    const response = await OAuth2APIClient.get(
      NASA_GCN_EVENTS_URL,
      {
        params,
        caller: "NasaGcn",
      }
    );

    return response.data;
  },

  async getEventById(id) {
    if (id === undefined || id === null) {
      throw new Error("An event ID is required.");
    }

    const response = await OAuth2APIClient.get(
      `${NASA_GCN_EVENTS_URL}/${encodeURIComponent(id)}`,
      {
        caller: "NasaGcn",
      }
    );

    return response.data;
  },
};

export default NasaGcnService;
