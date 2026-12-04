import axios from "axios";

let API_URL;

if (import.meta.env.PROD && import.meta.env.VUE_APP_API_URL) {
  API_URL = "https://" + import.meta.env.VUE_APP_API_URL;
} else {
  API_URL = "";
}

const apiCall = function (method, url, headers, data) {
  return new Promise((resolve, reject) => {
    axios({
      method: method,
      url: API_URL + "/api/v1" + url,
      headers: headers,
      data: data,
      // A token given explicitly (email links) is not the session's token.
      explicitToken: Boolean(headers && headers.Authorization),
    })
      .then(function (response) {
        resolve(response);
      })
      .catch(function (error) {
        reject(error);
      });
  });
};

export default {
  // Revokes the session on the server. The access token may be expired.
  async logout(accessToken) {
    delete axios.defaults.headers.common.Authorization;
    if (!accessToken) {
      return;
    }
    return apiCall("POST", `/logout`, {
      Authorization: `Bearer ${accessToken}`,
    }).catch(function () {
      // The session is cleared locally anyway.
    });
  },
  async login(username, password) {
    return apiCall("POST", `/login`, null, {
      username: username,
      password: password,
    }).then(function (response) {
      axios.defaults.headers.common.Authorization = `Bearer ${response.data.access_token}`;
      return response;
    });
  },
  async refreshToken(token) {
    return apiCall("POST", `/refresh`, null, {
      refresh_token: token,
    }).then(function (response) {
      axios.defaults.headers.common.Authorization = `Bearer ${response.data.access_token}`;
      return response;
    });
  },
  async getRoles() {
    return apiCall("GET", `/members/roles`, {}, null);
  },
  async getEvent(uuid, token) {
    let authorizationHeader = {};
    if (token != null) {
      authorizationHeader = { Authorization: `Bearer ${token}` };
    }
    return apiCall("GET", `/events/${uuid}`, authorizationHeader, null);
  },
  // notify false: the members are not told that the event was updated.
  async editEvent(event, notify = true) {
    const query = notify ? "" : "?notify=false";
    return apiCall("PUT", `/events/${event.uuid}${query}`, {}, event);
  },
  // notify true: the members are told by email about the new event. Without
  // it, the event is created without sending anything.
  async createEvent(event, notify = false) {
    const query = notify ? "?notify=true" : "";
    return apiCall("POST", `/events${query}`, {}, event);
  },
  // notify false: the members are not told that the event was deleted.
  async deleteEvent(eventUuid, notify = true) {
    const query = notify ? "" : "?notify=false";
    return apiCall("DELETE", `/events/${eventUuid}${query}`, {}, null);
  },
  // reason: "weather", "technical" or "other". notify false: the members are
  // not told that the event is cancelled.
  async cancelEvent(eventUuid, { reason, note }, notify = true) {
    const query = notify ? "" : "?notify=false";
    return apiCall(
      "POST",
      `/events/${eventUuid}/cancel${query}`,
      {},
      { reason, note }
    );
  },
  // notify false: the members are not told that the event takes place after all.
  async restoreEvent(eventUuid, notify = true) {
    const query = notify ? "" : "?notify=false";
    return apiCall("POST", `/events/${eventUuid}/restore${query}`, {}, null);
  },
  async presenceEvent(eventUuid, memberUuid, presence) {
    return apiCall(
      "POST",
      `/events/${eventUuid}/members/${memberUuid}`,
      {},
      { presence: presence }
    );
  },
  async participateEvent(memberUuid, eventUuid, participation, token) {
    let authorizationHeader = {};
    if (token != null) {
      authorizationHeader = { Authorization: `Bearer ${token}` };
    }
    return apiCall(
      "POST",
      `/members/${memberUuid}/events/${eventUuid}`,
      authorizationHeader,
      { answer: participation }
    );
  },
  async getMember(uuid) {
    return apiCall("GET", `/members/${uuid}`, {}, null);
  },
  async getMembers(options) {
    let endpoint = "/members";
    let queryParams = [];
    if (options && options.type.length > 0) {
      queryParams.push(`type=${options.type}`);
    }
    if (options && options.status.length > 0) {
      queryParams.push(`status=${options.status}`);
    }
    queryParams = queryParams.join("&");
    endpoint = [endpoint, queryParams].join("?");
    return apiCall("GET", endpoint, {}, null);
  },
  async editMember(member) {
    return apiCall("PUT", `/members/${member.uuid}`, {}, member);
  },
  async createMember(member) {
    return apiCall("POST", `/members`, {}, member);
  },
  async deleteMember(memberUuid) {
    return apiCall("DELETE", `/members/${memberUuid}`, {}, null);
  },
  // Keeps a member who would be deleted for inactivity: their delay starts again.
  async keepMember(memberUuid) {
    return apiCall("POST", `/members/${memberUuid}/keep`, {}, null);
  },
  // Brings back a deleted member, as long as their data is not erased.
  async restoreMember(memberUuid) {
    return apiCall("POST", `/members/${memberUuid}/restore`, {}, null);
  },
  async setMemberStatus(memberUuid, status) {
    return apiCall("PUT", `/members/${memberUuid}/status`, {}, { status });
  },
  async getEvents(options) {
    let endpoint = "/events";
    if (options) {
      endpoint = `${endpoint}?page=${options.page}&limit=${options.limit}`;
      // Types of events to list; without it the API lists them all.
      if (options.type && options.type.length > 0) {
        endpoint = `${endpoint}&type=${options.type.join(",")}`;
      }
    }
    return apiCall("GET", endpoint, {}, null);
  },
  async sendEventReminders(eventUuid, { audience, memberUuids }) {
    const body = { audience };
    if (memberUuids && memberUuids.length > 0) {
      body.memberUuids = memberUuids;
    }
    return apiCall("POST", `/events/${eventUuid}/reminders`, {}, body);
  },
  async getEventParticipation(eventUuid, options) {
    let endpoint = `/events/${eventUuid}/members`;
    let queryParams = [];
    if (options && options.type) {
      queryParams.push(`type=${options.type}`);
    }
    if (options && options.status) {
      queryParams.push(`status=${options.status}`);
    }
    queryParams = queryParams.join("&");
    endpoint = [endpoint, queryParams].join("?");

    return apiCall("GET", endpoint, {}, null);
  },
  async getInitialize() {
    return apiCall("GET", "/initialize", null, null);
  },
  async initialize(payload) {
    return apiCall("POST", "/initialize", null, payload);
  },
  async resendEmail(userUuid) {
    return apiCall("GET", `/members/${userUuid}/registration`, {}, null);
  },
  async resetPassword(username, password, token) {
    return apiCall(
      "POST",
      `/reset_credentials`,
      { Authorization: `Bearer ${token}` },
      { username: username, password: password }
    );
  },
  async forgotPassword(email) {
    return apiCall("POST", `/forgot_password`, {}, { email: email });
  },
  async changePassword(password) {
    return apiCall("POST", `/change_password`, {}, { password: password });
  },
  async version() {
    return apiCall("GET", `/version`, {}, {});
  },
  async getCastellsTypeList() {
    return apiCall("GET", `/castells/types`, {}, {});
  },
  async getCastellTypePositions(type) {
    return apiCall("GET", `/castells/types/${type}`, {}, {});
  },
  async getCastellModels(event) {
    let url = `/castells/models`;
    if (event) {
      url += `?event=${event}`;
    }
    return apiCall("GET", url, {}, {});
  },
  async getCastellModel(uuid) {
    return apiCall("GET", `/castells/models/${uuid}`, {}, {});
  },
  async createCastellModel(model) {
    return apiCall("POST", `/castells/models`, {}, model);
  },
  async updateCastellModel(model) {
    return apiCall("PUT", `/castells/models/${model.uuid}`, {}, model);
  },
  async deleteCastellModel(uuid) {
    return apiCall("DELETE", `/castells/models/${uuid}`, {}, {});
  },
  async attachCastellModel(modelUuid, eventUuid) {
    return apiCall(
      "POST",
      `/castells/models/${modelUuid}/events/${eventUuid}`,
      {},
      {}
    );
  },
  async detachCastellModel(modelUuid, eventUuid) {
    return apiCall(
      "DELETE",
      `/castells/models/${modelUuid}/events/${eventUuid}`,
      {},
      {}
    );
  },
  async getBadges() {
    return apiCall("GET", `/badges`, {}, null);
  },
  async getMemberBadges(memberUuid) {
    return apiCall("GET", `/members/${memberUuid}/badges`, {}, null);
  },
  async getBadgeMembers(badgeUuid) {
    return apiCall("GET", `/badges/${badgeUuid}/members`, {}, null);
  },
  async assignBadge(badgeUuid, memberUuids, notifyByEmail = false) {
    return apiCall(
      "POST",
      `/badges/${badgeUuid}/members`,
      {},
      { memberUuids, notifyByEmail }
    );
  },
  async removeBadge(badgeUuid, memberUuids) {
    return apiCall(
      "DELETE",
      `/badges/${badgeUuid}/members`,
      {},
      { memberUuids }
    );
  },
  async getDuesCollections(season) {
    const query = season ? `?season=${season}` : "";
    return apiCall("GET", `/dues/collections${query}`, {}, null);
  },
  async setDuesCollections(season, collections) {
    return apiCall("PUT", `/dues/collections/${season}`, {}, { collections });
  },
  async getMemberDues(memberUuid) {
    return apiCall("GET", `/members/${memberUuid}/dues`, {}, null);
  },
  async getDuesStates(season) {
    const query = season ? `?season=${season}` : "";
    return apiCall("GET", `/dues/states${query}`, {}, null);
  },
  async recordDues({ memberUuid, collectionUuids, action, note }) {
    return apiCall(
      "POST",
      `/dues/entries`,
      {},
      { memberUuid, collectionUuids, action, note: note || "" }
    );
  },
  async getEventTemplates() {
    return apiCall("GET", `/event-templates`, {}, null);
  },
  async createEventTemplate(template) {
    return apiCall("POST", `/event-templates`, {}, template);
  },
  async updateEventTemplate(template) {
    return apiCall("PUT", `/event-templates/${template.uuid}`, {}, template);
  },
  async deleteEventTemplate(uuid) {
    return apiCall("DELETE", `/event-templates/${uuid}`, {}, null);
  },
  async getDuesSettings() {
    return apiCall("GET", `/dues/settings`, {}, null);
  },
  async setDuesSettings(settings) {
    return apiCall("PUT", `/dues/settings`, {}, settings);
  },
  async getMemberAttendance(memberUuid) {
    return apiCall("GET", `/members/${memberUuid}/attendance`, {}, null);
  },
  async getDuesAttendance() {
    return apiCall("GET", `/dues/attendance`, {}, null);
  },
  async getReportData() {
    return apiCall("GET", `/reports/data`, {}, null);
  },
  async getLastPracticesReport() {
    return apiCall("GET", `/reports/last-practices`, {}, null);
  },
  async getDuesLog(filters) {
    const queryParams = [];
    ["member", "collection", "actor", "season", "limit", "offset"].forEach(
      function (name) {
        if (filters && filters[name]) {
          queryParams.push(`${name}=${encodeURIComponent(filters[name])}`);
        }
      }
    );
    const query = queryParams.length > 0 ? `?${queryParams.join("&")}` : "";
    return apiCall("GET", `/dues/log${query}`, {}, null);
  },
};
