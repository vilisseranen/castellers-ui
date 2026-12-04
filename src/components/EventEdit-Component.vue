<template>
  <div>
    <div class="box" id="eventCreate">
      <p class="title is-3">
        <span v-text="$t('events.' + actionLabel)"></span
        ><span
          class="tag"
          style="margin-left: 10px"
          v-if="(uuid || linkToken) && actionLabel !== 'create' && !cancelled"
          v-bind:class="{
            'is-success': event.participation == 'yes',
            'is-danger': event.participation == 'no',
            'is-warning': event.participation == '',
          }"
          v-text="$t('events.' + participationLabel)"
        >
        </span>
      </p>

      <div class="notification is-danger cancelled-notice" v-if="cancelled">
        <p class="title is-5">
          <span class="icon">
            <i class="fas fa-ban"></i>
          </span>
          {{ $t("events.cancelledNotice") }}
        </p>
        <p v-if="event.cancelReason">
          {{
            $t("events.cancelledReason", {
              reason: $t("events.cancelReasons." + event.cancelReason),
            })
          }}
        </p>
        <p class="cancelled-note" v-if="event.cancelNote">
          {{ event.cancelNote }}
        </p>
      </div>

      <event-templates
        v-if="!readonly && type === 'admin'"
        :event="currentEvent"
        :creating="currentEvent.uuid === undefined"
        @apply="applyTemplate"
      ></event-templates>

      <div class="columns is-multiline">
        <div class="field column is-3" v-if="!readonly">
          <fieldset disabled>
            <label class="label">{{ $t("general.id") }}</label>
            <div class="control is-expanded">
              <input class="input" type="text" v-model="currentEvent.uuid" />
            </div>
          </fieldset>
        </div>
        <div class="field column is-7">
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("general.name")
          }}</label>
          <div class="control is-expanded">
            <input
              :disabled="readonly ? true : false"
              class="input"
              type="text"
              :placeholder="$t('events.nameDescription')"
              v-model="currentEvent.name"
            />
          </div>
        </div>
        <div class="field column is-2">
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("events.type")
          }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                name="type"
                variant="practice"
                nativeValue="practice"
                :disabled="readonly ? true : false"
                v-model="event.type"
                >{{ $t("events.practiceType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="presentation"
                nativeValue="presentation"
                :disabled="readonly ? true : false"
                v-model="event.type"
                >{{ $t("events.presentationType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="social"
                nativeValue="social"
                :disabled="readonly ? true : false"
                v-model="event.type"
                >{{ $t("events.socialType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="music"
                nativeValue="music"
                :disabled="readonly ? true : false"
                v-model="event.type"
                >{{ $t("events.musicType") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div class="field column is-6">
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("events.start")
          }}</label>
          <div class="control is-expanded">
            <Datepicker
              :disabled="readonly ? true : false"
              v-model="startDateForCalendar"
              autoApply
              minutesIncrement="15"
              locale="fr"
              format="dd/MM/yyyy HH:mm"
              :transitions="false"
            />
          </div>
        </div>
        <div class="field column is-6">
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("events.end")
          }}</label>
          <div class="control is-expanded">
            <Datepicker
              :disabled="readonly ? true : false"
              v-model="endDateForCalendar"
              autoApply
              minutesIncrement="15"
              locale="fr"
              format="dd/MM/yyyy HH:mm"
              :transitions="false"
            />
          </div>
        </div>
        <div class="field column is-2" v-if="currentEvent.uuid === undefined">
          <label class="label">{{ $t("events.recurringEvent") }}</label>
          <o-field>
            <o-switch v-model="recurring" variant="info"></o-switch>
          </o-field>
        </div>
        <div class="field column is-2" v-if="!readonly">
          <label class="label">{{ $t("events.uniformRequired") }}</label>
          <o-field>
            <o-switch v-model="uniformRequiredSwitch" variant="info"></o-switch>
          </o-field>
        </div>
        <div class="field column is-4" v-if="!readonly && type === 'admin'">
          <event-dues
            editable
            v-model="currentEvent.duesCollectionUuid"
          ></event-dues>
          <p class="help" v-if="recurring && currentEvent.duesCollectionUuid">
            {{ $t("eventDues.recurringHelp") }}
          </p>
        </div>
        <div
          class="field column is-4"
          v-if="currentEvent.uuid === undefined && recurring"
        >
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("events.interval")
          }}</label>
          <o-radio
            name="interval"
            variant="primary"
            nativeValue="1w"
            v-model="currentEvent.recurring.interval"
            >{{ $t("events.1w") }}</o-radio
          >
          <o-radio
            name="interval"
            variant="info"
            nativeValue="1d"
            v-model="currentEvent.recurring.interval"
            >{{ $t("events.1d") }}</o-radio
          >
        </div>
        <div
          class="field column is-6"
          v-if="currentEvent.uuid === undefined && recurring"
        >
          <label class="label" v-bind:class="{ required: !readonly }">{{
            $t("events.until")
          }}</label>
          <Datepicker
            :disabled="readonly ? true : false"
            v-model="untilDateForCalendar"
            autoApply
            minutesIncrement="15"
            locale="fr"
            format="dd/MM/yyyy HH:mm"
            :transitions="false"
          />
        </div>
        <div class="column is-12" v-if="currentEvent.uniformRequired === 1">
          <div class="uniform-notice media">
            <div class="media-left">
              <span class="icon is-large has-text-link" aria-hidden="true">
                <i class="fas fa-tshirt fa-2x"></i>
              </span>
            </div>
            <div class="media-content">
              <p class="title is-6">{{ $t("events.uniformRequired") }}</p>
              <p class="content">{{ $t("events.uniformRequiredHelp") }}</p>
            </div>
          </div>
        </div>
        <div class="column is-12" v-if="currentEvent.duesCollectionUuid">
          <event-dues
            :model-value="currentEvent.duesCollectionUuid"
          ></event-dues>
        </div>
        <div class="column is-12">
          <div class="columns">
            <div
              class="field is-6 column"
              v-if="(readonly && event.locationName) || !readonly"
            >
              <label class="label" v-bind:class="{ note: !readonly }">{{
                $t("events.location")
              }}</label>
              <div class="control is-expanded" style="margin-bottom: 10px">
                <input
                  :disabled="readonly ? true : false"
                  class="input"
                  type="text"
                  :placeholder="$t('events.locationDescription')"
                  v-model="currentEvent.locationName"
                />
              </div>
              <l-map
                :zoom="zoom"
                :center="currentEvent.location"
                @click="setLocation"
                style="height: 400px; margin: 0; z-index: 0"
              >
                <l-tile-layer
                  :url="url"
                  :attribution="attribution"
                ></l-tile-layer>
                <l-marker :lat-lng="currentEvent.location"></l-marker>
              </l-map>
            </div>
            <div class="field is-6 column">
              <label class="label">{{ $t("events.description") }}</label>
              <div class="control is-expanded" style="margin-bottom: 10px">
                <textarea
                  :disabled="readonly ? true : false"
                  class="textarea"
                  type="text"
                  :placeholder="$t('events.descriptionDescription')"
                  v-model="currentEvent.description"
                ></textarea>
              </div>
            </div>
          </div>
        </div>
        <div class="field is-12 column" v-if="!readonly">
          <!-- Members are only told about changes to an event still to come:
               the choice is only offered then, as for a deletion. -->
          <!-- A new event is only announced when the admin asks for it. -->
          <div class="field" v-if="actionLabel === 'create' && upcoming">
            <label class="checkbox">
              <input type="checkbox" v-model="notifyOnCreate" />
              {{ $t("events.createNotify") }}
            </label>
            <p class="help">{{ $t("events.createNotifyHelp") }}</p>
          </div>
          <div class="field" v-if="actionLabel === 'update' && upcoming">
            <label class="checkbox">
              <input type="checkbox" v-model="notifyMembers" />
              {{ $t("events.updateNotify") }}
            </label>
            <p class="help">{{ $t("events.updateNotifyHelp") }}</p>
          </div>
          <div class="field-body">
            <div class="field">
              <p class="control">
                <button
                  type="submit"
                  class="button is-info"
                  @click.prevent="eventEdit"
                  v-if="actionLabel === 'update'"
                >
                  {{ $t("events.updateButton") }}
                </button>
                <button
                  type="submit"
                  class="button is-info"
                  @click.prevent="eventEdit"
                  v-if="actionLabel === 'create'"
                >
                  {{ $t("events.createButton") }}
                </button>
              </p>
            </div>
          </div>
          <!-- Cancelling keeps the event in the list, shown as cancelled. -->
          <div class="buttons mt-4" v-if="actionLabel === 'update'">
            <button
              type="button"
              class="button is-danger is-light"
              v-if="!cancelled"
              @click="cancelThisEvent"
            >
              <span class="icon">
                <i class="fas fa-ban"></i>
              </span>
              <span>{{ $t("events.cancelEvent") }}</span>
            </button>
            <button
              type="button"
              class="button is-success is-light"
              v-if="cancelled"
              @click="restoreThisEvent"
            >
              <span class="icon">
                <i class="fas fa-undo"></i>
              </span>
              <span>{{ $t("events.restoreEvent") }}</span>
            </button>
            <button
              type="button"
              class="button is-light"
              v-if="cancelled"
              @click="cancelThisEvent"
            >
              {{ $t("events.cancelChangeReason") }}
            </button>
          </div>
        </div>
      </div>
      <div v-if="!readonly">
        <hr />
        <div>
          <span class="required"></span>
          {{ $t("general.requiredFields") }}
        </div>
        <div>
          <span class="note"></span>
          {{ $t("events.noteLocation") }}
        </div>
      </div>
      <o-loading
        :is-full-page="true"
        v-model:active="isLoading"
        :can-cancel="false"
      ></o-loading>
    </div>
    <div class="box" v-if="models.length > 0">
      <p class="title is-3">{{ $t("castells.castellsScheduled") }}</p>
      <router-link
        v-if="castell.uuid"
        :to="{ name: 'castellEdit', params: { uuid: castell.uuid } }"
        class="button is-warning"
        >{{ $t("castells.edit") }}</router-link
      >
      <o-tabs
        :multiline="true"
        v-on:click="showCastellModel"
        v-model="activeCastell"
      >
        <template v-for="(model, index) in models" :key="model.uuid">
          <o-tab-item
            :value="String(index)"
            :label="model.name + ' (' + model.type + ')'"
            on:click="showCastellModel()"
          >
          </o-tab-item>
        </template>
      </o-tabs>
      <castell :castell="castell" ref="drawing" readonly></castell>
    </div>
    <div class="box" v-if="this.type === 'admin' && this.event.uuid">
      <label class="label"
        >{{
          $t("events.presentRegistered").replace(/^\w/, (c) => c.toUpperCase())
        }}
        ({{ this.countPresent() }} / {{ this.countRegistered() }})</label
      >

      <div
        class="mt-4 mb-4"
        style="padding: 1rem; background: #f5f5f5; border-radius: 4px"
      >
        <p class="label">{{ $t("events.remindersTitle") }}</p>
        <o-field :label="$t('events.remindersAudience')">
          <o-select v-model="reminderAudience" expanded>
            <option value="default">
              {{ $t("events.remindersAudienceDefault") }}
            </option>
            <option value="no_answer_active">
              {{ $t("events.remindersAudienceNoAnswerActive") }}
            </option>
            <option value="no_answer_active_paused">
              {{ $t("events.remindersAudienceNoAnswerActivePaused") }}
            </option>
            <option value="members">
              {{ $t("events.remindersAudienceMembers") }}
            </option>
          </o-select>
        </o-field>
        <p v-if="reminderAudience === 'default'" class="help mb-3">
          {{ $t("events.remindersAudienceDefaultHelp") }}
        </p>
        <p v-if="isMusic && reminderAudience !== 'members'" class="help mb-3">
          <span class="icon is-small"><i class="fas fa-music"></i></span>
          {{ $t("events.remindersMusiciansOnly") }}
        </p>
        <p
          v-if="reminderAudience === 'members' && selectedReminderCount === 0"
          class="help has-text-warning mb-3"
        >
          {{ $t("events.remindersSelectMembers") }}
        </p>
        <p
          v-if="reminderAudience === 'members' && selectedReminderCount > 0"
          class="help mb-3"
        >
          <span v-if="hiddenSelectedReminderCount > 0">
            {{
              $t("events.remindersSelectedHidden", {
                total: selectedReminderCount,
                hidden: hiddenSelectedReminderCount,
              })
            }}
          </span>
          <span v-else>
            {{
              $t("events.remindersSelectedCount", {
                count: selectedReminderCount,
              })
            }}
          </span>
        </p>
        <o-button
          variant="primary"
          :disabled="!canSendReminders"
          :loading="remindersLoading"
          @click="confirmSendReminders"
        >
          {{ $t("events.remindersSend") }}
        </o-button>
        <p class="help" v-if="cancelled">
          {{ $t("events.cancelledNoReminders") }}
        </p>
      </div>

      <member-filter
        v-model:types="this.memberTypes"
        v-model:statuses="this.memberStatuses"
        @filterMembers="listParticipants"
      ></member-filter>

      <div class="field mt-4">
        <label class="label">{{ $t("events.filterParticipantsSearch") }}</label>
        <div class="field has-addons">
          <div class="control is-expanded">
            <input
              class="input"
              type="search"
              v-model="participantSearchQuery"
              :placeholder="$t('events.filterParticipantsSearchPlaceholder')"
              autocomplete="off"
            />
          </div>
          <div class="control">
            <button
              type="button"
              class="button is-light"
              @click="participantSearchQuery = ''"
              :disabled="!participantSearchQuery.trim()"
              :aria-label="$t('events.clearParticipantSearch')"
            >
              {{ $t("events.clearParticipantSearch") }}
            </button>
          </div>
        </div>
      </div>

      <div class="field" v-if="isMusic">
        <o-checkbox v-model="musiciansOnly" variant="music">
          {{ $t("events.filterMusiciansOnly") }}
        </o-checkbox>
      </div>

      <span class="has-text-weight-bold">{{ $t("events.filterMembers") }}</span>
      <o-field grouped group-multiline>
        <div v-for="(column, index) in filters" :key="index" class="control">
          <o-checkbox v-model="column.display">
            {{ column.title }}
          </o-checkbox>
        </div>
      </o-field>

      <o-table
        :data="filteredParticipation"
        ref="table"
        :default-sort="['participation', 'asc']"
        icon-pack="fas"
        :row-class="
          (row, index) =>
            (row.presence === 'yes' && !filters.present.display) ||
            (row.presence === 'no' && !filters.absent.display) ||
            (row.participation === 'yes' &&
              !filters.participationYes.display) ||
            (row.participation === 'no' && !filters.participationNo.display)
              ? 'is-hidden'
              : ''
        "
      >
        <o-table-column
          v-if="reminderAudience === 'members'"
          v-slot="props"
          field="reminderSelect"
          width="40"
          centered
        >
          <o-checkbox
            :model-value="isReminderMemberSelected(props.row.uuid)"
            @update:model-value="
              (checked) => setReminderMemberSelected(props.row.uuid, checked)
            "
          />
        </o-table-column>
        <o-table-column
          v-slot="props"
          field="name"
          :label="participationColumns['name']"
        >
          {{ props.row.firstName }} {{ props.row.lastName }}
          <span
            class="tag is-canalla is-light is-rounded canalla-tag"
            v-if="props.row.type === 'canalla'"
          >
            <span class="icon is-small">
              <i class="fas fa-child-reaching"></i>
            </span>
            <span>{{ $t("members.canallaType") }}</span>
          </span>
          <span
            class="tag is-music is-light is-rounded canalla-tag"
            v-if="props.row.musician === 1"
            :title="$t('members.musician')"
          >
            <span class="icon is-small">
              <i class="fas fa-music"></i>
            </span>
          </span>
        </o-table-column>
        <o-table-column
          v-slot="props"
          field="roles"
          :label="participationColumns['roles']"
        >
          {{ props.row.roles }}
        </o-table-column>
        <o-table-column
          v-slot="props"
          field="participation"
          :label="participationColumns['participation']"
          sortable
        >
          <div class="tags">
            <span
              class="tag is-success"
              v-if="props.row.participation == 'yes'"
              >{{ $t("events.participationYes") }}</span
            >
            <span
              class="tag is-danger"
              v-if="props.row.participation == 'no'"
              >{{ $t("events.participationNo") }}</span
            >
          </div>
        </o-table-column>
        <o-table-column
          v-slot="props"
          field="presence"
          :label="participationColumns['presence']"
          sortable
        >
          <div class="tags">
            <span class="tag is-success" v-if="props.row.presence == 'yes'">{{
              $t("members.present")
            }}</span>
            <span class="tag is-danger" v-if="props.row.presence == 'no'">{{
              $t("members.absent")
            }}</span>
          </div>
        </o-table-column>

        <o-table-column
          v-if="duesCollection"
          v-slot="props"
          field="dues"
          :label="$t('dues.kindsShort.' + duesCollection.kind)"
        >
          <div v-if="paysDues(props.row)">
            <span
              class="tag is-success"
              v-if="duesStatus(props.row) === 'paid'"
            >
              {{ $t("dues.actions.paid") }}
              <button
                type="button"
                class="delete is-small"
                :aria-label="$t('eventDues.untick')"
                @click="untickDues(props.row)"
              ></button>
            </span>
            <span
              class="tag is-light"
              v-else-if="duesStatus(props.row) === 'exempt'"
              >{{ $t("dues.actions.exempt") }}</span
            >
            <button
              type="button"
              class="button is-small is-warning is-light"
              v-else
              :disabled="duesSaving"
              @click="tickDues(props.row)"
            >
              {{ $t("eventDues.tick") }}
            </button>
          </div>
        </o-table-column>

        <o-table-column
          v-slot="props"
          field="setPresence"
          :label="participationColumns['setPresence']"
          centered
          width="50"
        >
          <!-- Nobody was present at a cancelled event. -->
          <template v-if="!cancelled">
            <a v-on:click="presence(currentEvent.uuid, props.row.uuid, 'yes')">
              <span class="icon">
                <i class="fas fa-check has-text-success"></i>
              </span>
            </a>
            <a v-on:click="presence(currentEvent.uuid, props.row.uuid, 'no')">
              <span class="icon">
                <i class="fas fa-times has-text-danger"></i>
              </span>
            </a>
            <a v-on:click="presence(currentEvent.uuid, props.row.uuid, '')">
              <span class="icon">
                <i class="fas fa-minus has-text-info"></i>
              </span>
            </a>
          </template>
        </o-table-column>
      </o-table>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions, mapState } from "vuex";
import Datepicker from "@vuepic/vue-datepicker";
import { LMap, LTileLayer, LMarker } from "@vue-leaflet/vue-leaflet";
import Castell from "./CastellsDrawing-Component.vue";
import MemberFilter from "../components/MemberFilter-Component.vue";
import EventDues from "./EventDues-Component.vue";
import ConfirmModal from "./modals/Confirm-Modal.vue";
import EventTemplates from "./EventTemplatePicker-Component.vue";
import { escapeHtml } from "../api/htmlHelper";
import { eventMixin } from "../mixins/events.js";

import "@vuepic/vue-datepicker/dist/main.css";

import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// this part resolve an issue where the markers would not appear
delete Icon.Default.prototype._getIconUrl;

Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const L = window.L;

export default {
  mixins: [eventMixin],
  props: {
    readonly: Boolean,
  },
  components: {
    Castell,
    Datepicker,
    LMap,
    LTileLayer,
    LMarker,
    MemberFilter,
    EventDues,
    EventTemplates,
  },
  data() {
    const s = new Date(Date.now());
    s.setDate(s.getDate() + ((4 + 7 - s.getDay()) % 7)); // next thursday
    s.setHours(18, 45); // at 6:45PM
    const e = new Date(s);
    e.setHours(21, 30);
    const table = {
      data: [],
    };
    return {
      // Token of the participation link from an email, if any.
      linkToken: null,
      event: {
        startDate: Math.trunc(s.valueOf() / 1000),
        endDate: Math.trunc(e.valueOf() / 1000),
        recurring: {
          interval: "1w",
          until: 0,
        },
        type: "practice",
        location: {
          // defaults to college Brebeuf
          lat: 45.50073714334654,
          lng: -73.6241186484186,
        },
        locationName: "",
        description: "",
        uniformRequired: 0,
        duesCollectionUuid: "",
      }, // defaults are set here
      isLoading: false,
      // Tell the members by email when an upcoming event is updated.
      notifyMembers: true,
      // Tell the members by email about a new event: off unless ticked.
      notifyOnCreate: false,
      table,
      displayAllMembers: false,
      recurring: false,
      // map
      zoom: 16,
      url: "https://{s}.tile.osm.org/{z}/{x}/{y}.png",
      attribution:
        '&copy; <a href="https://osm.org/copyright">OpenStreetMap</a> contributors',
      participationColumns: {
        name: this.$t("general.name"),
        roles: this.$t("members.roles"),
        participation: this.$t("members.participation"),
        presence: this.$t("members.presence"),
        setPresence: this.$t("members.setPresence"),
      },
      filters: {
        present: { title: this.$t("members.present"), display: true },
        absent: { title: this.$t("members.absent"), display: true },
        participationYes: {
          title: this.$t("events.participationYes"),
          display: true,
        },
        participationNo: {
          title: this.$t("events.participationNo"),
          display: true,
        },
      },
      castell: {},
      castells: [],
      activeCastell: 0,
      participation: [],
      participantSearchQuery: "",
      // For a rehearsal of the musicians: only list the musicians. null: the
      // admin has not chosen, the musicians only.
      musiciansOnlyChoice: null,
      memberTypes: ["admin,member,canalla", "guest"],
      memberStatuses: ["active"],
      reminderAudience: "default",
      selectedReminderMemberUuids: {},
      remindersLoading: false,
      // Dues collected at this event, for the column of the presence table.
      duesCollection: null,
      // memberUuid -> state for that collection
      duesStates: {},
      duesSaving: false,
    };
  },
  watch: {
    "event.duesCollectionUuid": function () {
      this.loadDues();
    },
    recurring: function (val) {
      if (val) {
        this.currentEvent.recurring.until = this.currentEvent.startDate;
      } else {
        this.currentEvent.recurring.until = 0;
      }
    },
    models: async function () {
      const self = this;
      for (let i = 0; i < this.models.length; i++) {
        const promises = [];
        promises.push(
          self.getModel(self.models[i].uuid).then(function (response) {
            return response.data;
          })
        );
        promises.push(
          self.getPositions(self.models[i].type).then(function (response) {
            return response.data;
          })
        );
        if (this.type === "admin") {
          promises.push(
            self
              .getEventParticipation({ eventUuid: self.$route.params.uuid })
              .then(function (response) {
                return response.data;
              })
          );
        }
        await Promise.all(promises).then(function (responses) {
          const currentCastell = JSON.parse(JSON.stringify(responses[0]));
          currentCastell.positions = [...responses[1].positions];
          if (responses.length > 2) {
            currentCastell.castellers = responses[2];
          }
          self.castells.push(currentCastell);
        });
        if (i === 0) {
          self.castell = JSON.parse(JSON.stringify(self.castells[0]));
        }
      }
    },
  },
  mounted() {
    const query = { ...this.$route.query };
    this.linkToken = query.t || null;
    if (query.t || query.a) {
      // Keep the link token out of the browser history.
      const rest = { ...query };
      ["t", "a", "m", "p"].forEach((key) => delete rest[key]);
      this.$router.replace({ query: rest });
    }
    this.loadEvent(this.$route.params.uuid, this.linkToken);
    this.listParticipants({
      statuses: this.memberStatuses,
      types: this.memberTypes,
    });
    this.checkAction(query);
    if (this.uuid) {
      this.$store.dispatch(
        "castells/getCastellModels",
        this.$route.params.uuid
      );
    }
  },
  computed: {
    ...mapGetters(["uuid", "type"]),
    ...mapState({
      models: function (state) {
        if (this.$route.params.uuid) {
          return state.castells.models.sort();
        } else {
          return [];
        }
      },
    }),
    columns: function () {
      return ["participant_name", "roles", "participation"];
    },
    actionLabel: function () {
      if (this.readonly) {
        return "show";
      }
      return this.event.uuid ? "update" : "create";
    },
    participationLabel: function () {
      let label = "participationNoAnswer";
      if (this.event.participation === "yes") {
        label = "participationYes";
      } else if (this.event.participation === "no") {
        label = "participationNo";
      }
      return label;
    },
    upcoming() {
      return this.currentEvent.startDate * 1000 > Date.now();
    },
    // A cancelled event is still shown, but nobody answers for it anymore
    // and no reminder is sent.
    cancelled() {
      return this.event.cancelled === 1;
    },
    currentEvent: {
      get: function () {
        return this.event;
      },
      set: function (newUuid) {
        this.currentEvent.uuid = newUuid;
      },
    },
    uniformRequiredSwitch: {
      get: function () {
        return this.currentEvent.uniformRequired === 1;
      },
      set: function (value) {
        this.currentEvent.uniformRequired = value ? 1 : 0;
      },
    },
    startDateForCalendar: {
      get: function () {
        return this.dateToCalendar(this.currentEvent.startDate);
      },
      set: function (newDate) {
        const originalStartdate = this.currentEvent.startDate;
        this.currentEvent.startDate = this.dateFromCalendar(newDate);
        if (this.currentEvent.startDate > this.currentEvent.endDate) {
          this.endDateForCalendar = this.dateToCalendar(
            this.dateFromCalendar(newDate) +
              this.currentEvent.endDate -
              originalStartdate
          );
        }
        if (
          this.recurring &&
          this.currentEvent.startDate > this.currentEvent.recurring.until
        ) {
          this.untilDateForCalendar = newDate;
        }
      },
    },
    endDateForCalendar: {
      get: function () {
        return this.dateToCalendar(this.currentEvent.endDate);
      },
      set: function (newDate) {
        const originalEnddate = this.currentEvent.endDate;
        this.currentEvent.endDate = this.dateFromCalendar(newDate);
        if (this.currentEvent.endDate < this.currentEvent.startDate) {
          this.startDateForCalendar = this.dateToCalendar(
            this.dateFromCalendar(newDate) -
              (originalEnddate - this.currentEvent.startDate)
          );
        }
      },
    },
    untilDateForCalendar: {
      get: function () {
        return this.dateToCalendar(this.currentEvent.recurring.until);
      },
      set: function (newDate) {
        this.currentEvent.recurring.until = this.dateFromCalendar(newDate);
      },
    },
    // A rehearsal of the musicians: it concerns the musicians only.
    isMusic() {
      return this.event.type === "music";
    },
    musiciansOnly: {
      get: function () {
        return this.musiciansOnlyChoice !== false;
      },
      set: function (value) {
        this.musiciansOnlyChoice = value;
      },
    },
    filteredParticipation: function () {
      const q = this.participantSearchQuery.trim().toLowerCase();
      let participation = this.participation;
      if (this.isMusic && this.musiciansOnly) {
        // Someone who answered or came stays listed, musician or not.
        participation = participation.filter(
          (row) => row.musician === 1 || row.participation || row.presence
        );
      }
      if (!q) {
        return participation;
      }
      return participation.filter((row) => {
        const first = String(row.firstName || "").toLowerCase();
        const last = String(row.lastName || "").toLowerCase();
        const email = String(row.email || "").toLowerCase();
        const full = `${first} ${last}`;
        return (
          full.includes(q) ||
          first.includes(q) ||
          last.includes(q) ||
          email.includes(q)
        );
      });
    },
    selectedReminderCount() {
      return Object.keys(this.selectedReminderMemberUuids).length;
    },
    hiddenSelectedReminderCount() {
      const visible = new Set(
        this.filteredParticipation.map((row) => row.uuid)
      );
      return Object.keys(this.selectedReminderMemberUuids).filter(
        (uuid) => !visible.has(uuid)
      ).length;
    },
    reminderRecipientCount() {
      if (this.reminderAudience === "members") {
        return this.selectedReminderCount;
      }
      if (this.reminderAudience === "no_answer_active") {
        return this.participation.filter(
          (m) =>
            this.getsReminders(m) &&
            m.status === "active" &&
            m.participation !== "yes" &&
            m.participation !== "no" &&
            m.participation !== "maybe"
        ).length;
      }
      if (this.reminderAudience === "no_answer_active_paused") {
        return this.participation.filter(
          (m) =>
            this.getsReminders(m) &&
            (m.status === "active" || m.status === "paused") &&
            m.participation !== "yes" &&
            m.participation !== "no" &&
            m.participation !== "maybe"
        ).length;
      }
      return null;
    },
    canSendReminders() {
      if (this.remindersLoading || this.cancelled) {
        return false;
      }
      if (this.reminderAudience === "members") {
        return this.selectedReminderCount > 0;
      }
      return true;
    },
  },
  methods: {
    ...mapActions({
      getEventParticipation: "events/getEventParticipation",
      getEvent: "events/getEvent",
      editEvent: "events/editEvent",
      presenceEvent: "events/presenceEvent",
      participateEvent: "events/participateEvent",
      sendEventReminders: "events/sendEventReminders",
      getPositions: "castells/getCastellTypePositions",
      getModel: "castells/getCastellModel",
      getDuesCollections: "dues/getCollections",
      getDuesStates: "dues/getStates",
      recordDues: "dues/record",
    }),
    // The reminders of a rehearsal of the musicians only go to the musicians.
    getsReminders(member) {
      return !this.isMusic || member.musician === 1;
    },
    // Values of a template chosen by the admin.
    applyTemplate(fields) {
      Object.assign(this.event, fields);
    },
    // Dues collected at this event: admins tick them in the presence table.
    async loadDues() {
      const collectionUuid = this.event.duesCollectionUuid;
      // Keep what is shown while the same collection is read again.
      if (!this.duesCollection || this.duesCollection.uuid !== collectionUuid) {
        this.duesCollection = null;
        this.duesStates = {};
      }
      if (!collectionUuid || this.type !== "admin" || !this.event.uuid) {
        return;
      }
      try {
        const collections = (await this.getDuesCollections()).data || [];
        const collection = collections.find((c) => c.uuid === collectionUuid);
        if (!collection || collectionUuid !== this.event.duesCollectionUuid) {
          return;
        }
        const states = (await this.getDuesStates(collection.season)).data || [];
        const byMember = {};
        states.forEach(function (s) {
          if (s.collectionUuid === collectionUuid) {
            byMember[s.memberUuid] = s.status;
          }
        });
        if (collectionUuid === this.event.duesCollectionUuid) {
          this.duesStates = byMember;
          this.duesCollection = collection;
        }
      } catch (error) {
        console.log(error);
      }
    },
    // The canalla and guests do not pay dues.
    paysDues(member) {
      return member.type === "member" || member.type === "admin";
    },
    duesStatus(member) {
      return this.duesStates[member.uuid] || "unpaid";
    },
    async setDues(member, action) {
      this.duesSaving = true;
      try {
        await this.recordDues({
          memberUuid: member.uuid,
          collectionUuids: [this.duesCollection.uuid],
          action,
          note: "",
        });
      } catch (error) {
        this.$root.$notifyNOK(this.$t("general.notifyFailure"));
        console.log(error);
      } finally {
        this.duesSaving = false;
      }
      // Whatever happened, show what is recorded now.
      await this.loadDues();
    },
    tickDues(member) {
      return this.setDues(member, "paid");
    },
    async untickDues(member) {
      const modalPromise = this.$oruga.modal.open({
        component: ConfirmModal,
        props: {
          // The modal renders its title as HTML.
          title: this.$t("eventDues.untickConfirm", {
            name: escapeHtml(`${member.firstName} ${member.lastName}`),
          }),
          confirm: this.$t("general.yes"),
          cancel: this.$t("general.cancel"),
        },
      });
      const result = await modalPromise.promise;
      if (result.action !== "yes") {
        return;
      }
      return this.setDues(member, "unpaid");
    },
    isReminderMemberSelected(uuid) {
      return Boolean(this.selectedReminderMemberUuids[uuid]);
    },
    setReminderMemberSelected(uuid, checked) {
      const next = { ...this.selectedReminderMemberUuids };
      if (checked) {
        next[uuid] = true;
      } else {
        delete next[uuid];
      }
      this.selectedReminderMemberUuids = next;
    },
    async confirmSendReminders() {
      const title =
        this.reminderAudience === "default"
          ? this.$t("events.remindersConfirmDefault")
          : this.$t("events.remindersConfirmTitle", {
              count: this.reminderRecipientCount,
            });
      const modalPromise = this.$oruga.modal.open({
        component: ConfirmModal,
        props: {
          title,
          confirm: this.$t("general.yes"),
          cancel: this.$t("general.cancel"),
        },
      });
      const result = await modalPromise.promise;
      if (result.action !== "yes") {
        return;
      }
      this.remindersLoading = true;
      const payload = { audience: this.reminderAudience };
      if (this.reminderAudience === "members") {
        payload.memberUuids = Object.keys(this.selectedReminderMemberUuids);
      }
      try {
        await this.sendEventReminders({
          eventUuid: this.currentEvent.uuid,
          ...payload,
        });
        this.$root.$notifyOK(this.$t("events.remindersQueued"));
      } catch {
        this.$root.$notifyNOK(this.$t("events.remindersFailed"));
      } finally {
        this.remindersLoading = false;
      }
    },
    checkAction(query) {
      // This page handles actions to participate to an event
      // if a is in query params, we also expect p and t
      if (query.a === "participate") {
        this.participate(query.m, this.$route.params.uuid, query.p, query.t);
      }
    },
    participate(memberUuid, eventUuid, participation, token) {
      const self = this;
      this.participateEvent({ memberUuid, eventUuid, participation, token })
        .then(function () {
          self.loadEvent(eventUuid, token);
        })
        .then(function () {
          self.$root.$notifyOK(self.$t("events.participationOK"));
        })
        .catch(function () {
          self.$root.$notifyNOK(self.$t("events.participationNOK"));
        });
    },
    // map
    setLocation(event) {
      if (!this.readonly && event.latlng !== undefined) {
        this.currentEvent.location = L.latLng(
          event.latlng.lat,
          event.latlng.lng
        );
      }
    },
    dateFromCalendar(dateToConvert) {
      if (dateToConvert) {
        const date = new Date(dateToConvert);
        date.setSeconds(0);
        return Math.trunc(date.getTime() / 1000);
      } else {
        return 0;
      }
    },
    dateToCalendar(dateToConvert) {
      if (dateToConvert) {
        const date = new Date(dateToConvert * 1000);
        return date.toISOString();
      } else {
        return "";
      }
    },
    eventEdit() {
      const self = this;
      self.isLoading = true;
      const notify = self.event.uuid
        ? !self.upcoming || self.notifyMembers
        : self.upcoming && self.notifyOnCreate;
      this.editEvent({ event: self.currentEvent, notify })
        .then(function (response) {
          self.isLoading = false;
          // Back to the default for the next change.
          self.notifyMembers = true;
          self.notifyOnCreate = false;
          if (!self.event.uuid) {
            self.$router.push({ path: `/eventEdit/${response.data.uuid}` });
            self.loadEvent(response.data.uuid);
          }
          self.$root.$notifyOK(self.$t("general.notifySuccess"));
        })
        .catch(function (error) {
          self.isLoading = false;
          self.$root.$notifyNOK(self.$t("general.notifyFailure"));
          console.log(error);
        });
    },
    cancelThisEvent() {
      this.changeCancellation(this.cancelEvent(this.event), "events.cancelOK");
    },
    restoreThisEvent() {
      this.changeCancellation(
        this.restoreEvent(this.event),
        "events.restoreOK"
      );
    },
    // Shows the event as it is once cancelled or restored. Only the state of
    // the cancellation is read back: the changes being typed in the form stay.
    changeCancellation(change, message) {
      const self = this;
      change
        .then(function (changed) {
          if (!changed) {
            return;
          }
          return self
            .getEvent({ uuid: self.event.uuid })
            .then(function (response) {
              self.event.cancelled = response.data.cancelled;
              self.event.cancelReason = response.data.cancelReason;
              self.event.cancelNote = response.data.cancelNote;
              self.$root.$notifyOK(self.$t(message));
            });
        })
        .catch(function (error) {
          console.log(error);
          self.$root.$notifyNOK(self.$t("general.notifyFailure"));
        });
    },
    loadEvent(uuid, token) {
      if (uuid) {
        const self = this;
        this.getEvent({ uuid, token })
          .then(function (response) {
            // If locationName is not set, use default coordinates
            if (response.data.locationName === "") {
              response.data.location = self.event.location;
            }
            self.event = response.data;
          })
          .catch((err) => console.log(err));
      }
    },
    listParticipants({ types, statuses }) {
      this.memberTypes = types;
      this.memberStatuses = statuses;
      var eventUuid = this.$route.params.uuid;
      if (eventUuid && this.type === "admin") {
        const self = this;
        this.getEventParticipation({
          eventUuid,
          type: this.memberTypes,
          status: this.memberStatuses,
        })
          .then(function (response) {
            self.participation = response.data;
            for (let i = 0; i < self.participation.length; i++) {
              self.participation[i].roles = self.participation[i].roles
                .sort()
                .join(", ");
            }
          })
          .catch((err) => console.log(err));
      }
    },
    updateFilter() {
      console.log("received update from component");
    },
    countRegistered() {
      return this.participation.filter(
        (member) => member.participation === "yes"
      ).length;
    },
    countPresent() {
      return this.participation.filter(
        (member) =>
          member.presence === "yes" ||
          (member.participation === "yes" && member.presence !== "no")
      ).length;
    },
    presence(eventUuid, memberUuid, presence) {
      const self = this;
      this.presenceEvent({ eventUuid, memberUuid, presence }).then(function () {
        self.listParticipants({
          statuses: self.memberStatuses,
          types: self.memberTypes,
        });
      });
    },
    showCastellModel() {
      this.castell = JSON.parse(
        JSON.stringify(this.castells[parseInt(this.activeCastell)])
      );
    },
  },
};
</script>

<style scoped>
.canalla-tag {
  margin-left: 0.4em;
  vertical-align: middle;
}
.cancelled-notice .title {
  margin-bottom: 0.5rem;
}
.cancelled-notice .cancelled-note {
  white-space: pre-line;
  margin-top: 0.25rem;
}
.uniform-notice {
  align-items: flex-start;
  padding: 0.75rem 1rem;
  background-color: #eff5fb;
  border-left: 4px solid #3273dc;
  border-radius: 4px;
}
.uniform-notice .media-left {
  margin-right: 1rem;
}
.uniform-notice .title {
  margin-bottom: 0.35rem;
}
.uniform-notice .content {
  margin-bottom: 0;
}
</style>
