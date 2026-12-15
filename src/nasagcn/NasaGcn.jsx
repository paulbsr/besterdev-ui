
import React, { useCallback, useEffect, useState } from "react";
import NasaGcnService from "./NasaGcnService";
import "./NasaGcn.css";

const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
};

const formatNumber = (value, decimals = 3) => {
  if (value === null || value === undefined) return "N/A";

  return Number(value).toFixed(decimals);
};

const NasaGcn = () => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [eventNameFilter, setEventNameFilter] = useState("");
  const [alertTypeFilter, setAlertTypeFilter] = useState("");

  const [sortField, setSortField] = useState("alertDatetime");
  const [sortDirection, setSortDirection] = useState("desc");

  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await NasaGcnService.getEvents({
        page,
        size: pageSize,
        sort: `${sortField},${sortDirection}`,
        eventName: eventNameFilter,
        alertType: alertTypeFilter,
      });

      setEvents(result.content || []);
      setTotalPages(result.totalPages || 0);
      setTotalElements(result.totalElements || 0);


    } catch (err) {
      console.error("Failed to load NASA GCN events:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load NASA GCN events."
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    pageSize,
    sortField,
    sortDirection,
    eventNameFilter,
    alertTypeFilter,
  ]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(0);
    setSelectedEvent(null);
  };

  const handleSelectEvent = async (event) => {
    setSelectedEvent(event);
    setDetailLoading(true);

    try {
      const detail = await NasaGcnService.getEventById(event.id);
      setSelectedEvent(detail);
    } catch (err) {
      console.error("Failed to load NASA GCN event details:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load event details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((current) =>
        current === "asc" ? "desc" : "asc"
      );
    } else {
      setSortField(field);
      setSortDirection("desc");
    }

    setPage(0);
  };

  const getSortIndicator = (field) => {
    if (sortField !== field) return "";

    return sortDirection === "asc" ? " ▲" : " ▼";
  };

  const getAlertBadgeClass = (alertType) => {
    if (alertType?.toLowerCase() === "update") {
      return "nasa-gcn-badge nasa-gcn-badge-update";
    }

    if (alertType?.toLowerCase() === "initial") {
      return "nasa-gcn-badge nasa-gcn-badge-initial";
    }

    return "nasa-gcn-badge";
  };

  return (
    <div className="nasa-gcn-container">
      <div className="nasa-gcn-header">
        <div>
          <h1>NASA GCN Alerts</h1>
          <p>
            General Coordinates Network · Astrophysical transient alerts
          </p>
        </div>

        <button
          type="button"
          className="nasa-gcn-refresh"
          onClick={loadEvents}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="nasa-gcn-summary">
        <div className="nasa-gcn-summary-card">
          <span>Total alerts</span>
          <strong>{totalElements}</strong>
        </div>

        <div className="nasa-gcn-summary-card">
          <span>Events on page</span>
          <strong>{events.length}</strong>
        </div>

        <div className="nasa-gcn-summary-card">
          <span>Pages</span>
          <strong>{totalPages}</strong>
        </div>
      </div>

      <form className="nasa-gcn-filters" onSubmit={handleSearch}>
        <div className="nasa-gcn-filter-field">
          <label htmlFor="nasa-event-name">Event name</label>
          <input
            id="nasa-event-name"
            type="text"
            value={eventNameFilter}
            onChange={(event) =>
              setEventNameFilter(event.target.value)
            }
            placeholder="e.g. IceCube-261123A"
          />
        </div>

        <div className="nasa-gcn-filter-field">
          <label htmlFor="nasa-alert-type">Alert type</label>
          <select
            id="nasa-alert-type"
            value={alertTypeFilter}
            onChange={(event) =>
              setAlertTypeFilter(event.target.value)
            }
          >
            <option value="">All alert types</option>
            <option value="initial">Initial</option>
            <option value="update">Update</option>
          </select>
        </div>

        <button type="submit" className="nasa-gcn-search">
          Apply filters
        </button>
      </form>

      {error && (
        <div className="nasa-gcn-error" role="alert">
          {error}
        </div>
      )}

      <div className="nasa-gcn-content">
        <section className="nasa-gcn-list-section">
          <div className="nasa-gcn-section-heading">
            <h2>Alert records</h2>
            <span>{totalElements} records</span>
          </div>

          {loading ? (
            <div className="nasa-gcn-message">
              Loading NASA GCN alerts...
            </div>
          ) : events.length === 0 ? (
            <div className="nasa-gcn-message">
              No alerts found.
            </div>
          ) : (
            <div className="nasa-gcn-table-wrapper">
              <table className="nasa-gcn-table">
                <thead>
                  <tr>
                    <th>
                      <button onClick={() => handleSort("eventName")}>
                        Event{getSortIndicator("eventName")}
                      </button>
                    </th>
                    <th>Type</th>
                    <th>Mission</th>
                    <th>
                      <button onClick={() => handleSort("alertDatetime")}>
                        Alert date{getSortIndicator("alertDatetime")}
                      </button>
                    </th>
                    <th>Position</th>
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className={
                        selectedEvent?.id === event.id
                          ? "nasa-gcn-selected-row"
                          : ""
                      }
                      onClick={() => handleSelectEvent(event)}
                    >
                      <td>
                        <strong>{event.eventName || "Unknown"}</strong>
                        <small>ID: {event.id}</small>
                      </td>

                      <td>
                        <span className={getAlertBadgeClass(event.alertType)}>
                          {event.alertType || "Unknown"}
                        </span>
                      </td>

                      <td>{event.mission || "N/A"}</td>

                      <td>{formatDate(event.alertDatetime)}</td>

                      <td>
                        {formatNumber(event.ra, 2)}°,
                        {" "}{formatNumber(event.declination, 2)}°
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="nasa-gcn-pagination">
            <button
              type="button"
              disabled={page === 0 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </section>

        <section className="nasa-gcn-detail-section">
          <h2>Alert details</h2>

          {!selectedEvent ? (
            <div className="nasa-gcn-message">
              Select an alert record to view its details.
            </div>
          ) : detailLoading ? (
            <div className="nasa-gcn-message">
              Loading alert details...
            </div>
          ) : (
            <div className="nasa-gcn-detail">
              <div className="nasa-gcn-detail-heading">
                <h3>{selectedEvent.eventName}</h3>
                <span className={getAlertBadgeClass(selectedEvent.alertType)}>
                  {selectedEvent.alertType}
                </span>
              </div>

              <p className="nasa-gcn-detail-subtitle">
                {selectedEvent.pipeline}
              </p>

              <h4>Identification</h4>
              <dl>
                <dt>Notice ID</dt>
                <dd>{selectedEvent.noticeId || "N/A"}</dd>

                <dt>Mission</dt>
                <dd>{selectedEvent.mission || "N/A"}</dd>

                <dt>Instrument</dt>
                <dd>{selectedEvent.instrument || "N/A"}</dd>

                <dt>Messenger</dt>
                <dd>{selectedEvent.messenger || "N/A"}</dd>

                <dt>Topology</dt>
                <dd>{selectedEvent.alertTopology || "N/A"}</dd>

                <dt>Alert tense</dt>
                <dd>{selectedEvent.alertTense || "N/A"}</dd>
              </dl>

              <h4>Timing</h4>
              <dl>
                <dt>Alert datetime</dt>
                <dd>{formatDate(selectedEvent.alertDatetime)}</dd>

                <dt>Trigger time</dt>
                <dd>{formatDate(selectedEvent.triggerTime)}</dd>

                <dt>Received at</dt>
                <dd>{formatDate(selectedEvent.receivedAt)}</dd>
              </dl>

              <h4>Coordinates and measurements</h4>
              <dl>
                <dt>Right ascension</dt>
                <dd>{formatNumber(selectedEvent.ra, 4)}°</dd>

                <dt>Declination</dt>
                <dd>{formatNumber(selectedEvent.declination, 4)}°</dd>

                <dt>RA/Dec error</dt>
                <dd>{formatNumber(selectedEvent.raDecError, 3)}°</dd>

                <dt>Containment probability</dt>
                <dd>
                  {formatNumber(
                    selectedEvent.containmentProbability * 100,
                    1
                  )}%
                </dd>

                <dt>Neutrino energy</dt>
                <dd>{formatNumber(selectedEvent.nuEnergy, 2)}</dd>

                <dt>Astrophysical probability</dt>
                <dd>
                  {formatNumber(selectedEvent.pastro * 100, 2)}%
                </dd>

                <dt>False alarm rate</dt>
                <dd>{selectedEvent.far ?? "N/A"}</dd>

                <dt>Systematic included</dt>
                <dd>
                  {selectedEvent.systematicIncluded ? "Yes" : "No"}
                </dd>
              </dl>

              {selectedEvent.healpixUrl && (
                <div className="nasa-gcn-skymap">
                  <a
                    href={selectedEvent.healpixUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open HEALPix sky map
                  </a>
                </div>
              )}

              <details className="nasa-gcn-raw">
                <summary>View raw GCN JSON payload</summary>
                <pre>
                  {JSON.stringify(selectedEvent.rawPayload, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default NasaGcn;
