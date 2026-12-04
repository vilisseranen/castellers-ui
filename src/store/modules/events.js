import api from "../../api/castellers";
import helper from "../../api/dateTimeHelper";
// import Vue from "vue";

// initial state
const state = () => ({
  events: [],
  pagination: {
    page: 0,
    limit: 12,
  },
  // Kinds of events shown in the list. null: the member has not chosen, the
  // default applies (see the filter getter).
  filter: {
    practice: null,
    music: null,
  },
});

// getters
const getters = {
  // What the list shows: the choice of the member or, without one, castells
  // practices for everyone and the rehearsals of the musicians for the
  // musicians and the admins.
  filter: (state, getters, rootState, rootGetters) => ({
    practice: state.filter.practice !== null ? state.filter.practice : true,
    music:
      state.filter.music !== null
        ? state.filter.music
        : rootGetters.type === "admin" || rootGetters.musician === true,
  }),
  // Presentations and social events are always listed.
  shownTypes: (state, getters) => {
    const types = ["presentation", "social"];
    if (getters.filter.practice) {
      types.push("practice");
    }
    if (getters.filter.music) {
      types.push("music");
    }
    return types;
  },
};

// actions
const actions = {
  async getEvents(context) {
    api
      .getEvents({
        ...context.state.pagination,
        type: context.getters.shownTypes,
      })
      .then(function (response) {
        const events = [];
        for (let i = 0; i < response.data.length; i++) {
          events[i] = response.data[i];
          events[i].date = helper.extractDate(events[i].startDate);
          events[i].start = helper.extractTime(events[i].startDate);
          events[i].end = helper.extractTime(events[i].endDate);
        }
        context.commit("setEvents", events);
        return response;
      })
      .catch(function () {});
  },
  async participateEvent(
    context,
    { memberUuid, eventUuid, participation, token }
  ) {
    if (token) {
      return api.participateEvent(memberUuid, eventUuid, participation, token);
    }
    return api.participateEvent(memberUuid, eventUuid, participation);
  },
  async getEventParticipation(context, { eventUuid, type, status }) {
    const options = {};
    if (type) {
      options.type = type;
    }
    if (status) {
      options.status = status;
    }
    return api.getEventParticipation(eventUuid, options);
  },
  async getEventsParticipation(context) {
    await this.dispatch("events/getEvents");
    const events = context.state.events;
    for (const i in events) {
      const event = events[i];
      await api.getEventParticipation(event.uuid, {}).then(function (response) {
        event.members = response.data;
      });
      context.commit("setEvent", { event: events[i], index: i });
    }
  },
  async getEvent(context, { uuid, token }) {
    return api.getEvent(uuid, token).then(function (response) {
      for (let i = 0; i < context.state.events.length; i++) {
        if (context.state.events[i].uuid === response.data.uuid) {
          context.commit("setEvent", { event: response.data, index: i });
        }
      }
      return response;
    });
  },
  // notify false: the members are not told that the event was updated.
  // For a new event, the members are only told when notify is true.
  async editEvent(context, { event, notify = true }) {
    if (event.uuid !== undefined) {
      for (let i = 0; i < context.state.events.length; i++) {
        if (context.state.events[i].uuid === event.uuid) {
          context.commit("setEvent", { event: event, index: i });
        }
      }
      return api.editEvent(event, notify);
    } else {
      return api.createEvent(event, notify === true);
    }
  },
  async presenceEvent(context, { eventUuid, memberUuid, presence }) {
    return api.presenceEvent(eventUuid, memberUuid, presence);
  },
  async sendEventReminders(context, { eventUuid, audience, memberUuids }) {
    return api.sendEventReminders(eventUuid, { audience, memberUuids });
  },
  changePagination(context, pagination) {
    context.commit("setPagination", pagination);
    context.dispatch("getEvents");
  },
  // kind: "practice" or "music". shown: true or false.
  setFilter(context, { kind, shown }) {
    context.commit("setFilter", { kind, shown });
    context.dispatch("getEvents");
  },
};

// mutations
const mutations = {
  setEvent(state, { event, index }) {
    for (const key in state.events[index]) {
      if (event[key] === undefined) {
        event[key] = state.events[index][key];
      }
    }
    state.events.splice(index, 1, event);
  },
  setEvents(state, events) {
    state.events = events;
  },
  setPagination(state, pagination) {
    state.pagination = pagination;
  },
  setFilter(state, { kind, shown }) {
    state.filter[kind] = shown;
  },
  reset(state) {
    state.events = [];
    state.filter = { practice: null, music: null };
  },
};

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};
