<template>
  <div class="box">
    <template v-if="canEdit">
      <p
        class="title is-3"
        v-if="actionLabel === 'update' && current_user.uuid != uuid"
      >
        {{ $t("members.update") }}
      </p>
      <p
        class="title is-3"
        v-if="actionLabel === 'update' && current_user.uuid == uuid"
      >
        {{ $t("members.updateMyProfile") }}
      </p>
      <p class="title is-3" v-if="actionLabel === 'create'">
        {{ $t("members.create") }}
      </p>
      <div class="columns is-multiline">
        <div class="field column is-3">
          <fieldset disabled>
            <label class="label">{{ $t("general.id") }}</label>
            <div class="control is-expanded">
              <input class="input" type="text" v-model="current_user.uuid" />
            </div>
          </fieldset>
        </div>
        <div class="field column is-3">
          <label class="label required">{{ $t("members.type") }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                name="type"
                variant="warning"
                nativeValue="guest"
                v-model="current_user.type"
                :disabled="type === 'admin' ? false : true"
                >{{ $t("members.guestType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="info"
                nativeValue="canalla"
                v-model="current_user.type"
                :disabled="type === 'admin' ? false : true"
                >{{ $t("members.canallaType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="primary"
                nativeValue="member"
                v-model="current_user.type"
                :disabled="type === 'admin' ? false : true"
                >{{ $t("members.memberType") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="type"
                variant="success"
                nativeValue="admin"
                v-model="current_user.type"
                :disabled="type === 'admin' ? false : true"
                >{{ $t("members.adminType") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div class="field column is-3">
          <label class="label required">{{ $t("members.language") }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                name="language"
                variant="undefined"
                nativeValue="fr"
                v-model="current_user.language"
                >{{ $t("members.languageFR") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="language"
                variant="undefined"
                nativeValue="en"
                v-model="current_user.language"
                >{{ $t("members.languageEN") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="language"
                variant="undefined"
                nativeValue="cat"
                v-model="current_user.language"
                >{{ $t("members.languageCAT") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div
          v-if="
            current_user.type !== 'guest' && current_user.type !== 'canalla'
          "
          class="field column is-3"
        >
          <label class="label">{{ $t("members.subscribeEmails") }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                v-bind="{ disabled: !this.user.uuid }"
                name="subscribed"
                variant="undefined"
                :nativeValue="0"
                v-model="current_user.subscribed"
                >{{ $t("general.no") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                v-bind="{ disabled: !this.user.uuid }"
                name="subscribed"
                variant="undefined"
                :nativeValue="1"
                v-model="current_user.subscribed"
                >{{ $t("general.yes") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div class="field column is-3">
          <label class="label required">{{ $t("members.firstName") }}</label>
          <div class="control is-expanded">
            <input class="input" type="text" v-model="current_user.firstName" />
          </div>
        </div>
        <div class="field column is-3">
          <label class="label required">{{ $t("members.lastName") }}</label>
          <div class="control is-expanded">
            <input class="input" type="text" v-model="current_user.lastName" />
          </div>
        </div>
        <div
          class="field column is-4"
          v-if="
            current_user.type !== 'guest' && current_user.type !== 'canalla'
          "
        >
          <label class="label required">{{ $t("members.email") }}</label>
          <div class="control is-expanded">
            <input class="input" type="text" v-model="current_user.email" />
          </div>
        </div>
        <div class="field column is-2">
          <label class="label">{{ $t("members.contact") }}</label>
          <div class="control is-expanded">
            <input
              class="input"
              type="text"
              v-model="current_user.contact"
              :placeholder="$t('members.contactDescription')"
            />
          </div>
        </div>
        <div class="field column is-3">
          <label class="label">{{ $t("members.height") }}</label>
          <div class="control is-expanded">
            <input
              class="input"
              type="text"
              v-model.lazy="heightDisplayed"
              :placeholder="heightExemple()"
            />
          </div>
        </div>
        <div class="field column is-3">
          <label class="label">{{ $t("members.units") }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                name="height"
                variant="primary"
                nativeValue="cm"
                v-model="height_unit"
                >{{ $t("members.cm") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="height"
                variant="success"
                nativeValue="ft"
                v-model="height_unit"
                >{{ $t("members.ft") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div class="field column is-3">
          <label class="label">{{ $t("members.weight") }}</label>
          <div class="control is-expanded">
            <input
              class="input"
              type="text"
              v-model.lazy="weightDisplayed"
              :placeholder="weightExemple()"
            />
          </div>
        </div>
        <div class="field column is-3">
          <label class="label">{{ $t("members.units") }}</label>
          <div class="control is-expanded">
            <div class="field">
              <o-radio
                name="weight"
                variant="primary"
                nativeValue="kg"
                v-model="weight_unit"
                >{{ $t("members.kg") }}</o-radio
              >
            </div>
            <div class="field">
              <o-radio
                name="weight"
                variant="success"
                nativealue="lb"
                v-model="weight_unit"
                >{{ $t("members.lb") }}</o-radio
              >
            </div>
          </div>
        </div>
        <div class="field column is-8" v-if="type === 'admin'">
          <label class="label">{{ $t("members.roles") }}</label>
          <div class="control is-expanded">
            <Multiselect
              v-model="current_user.roles"
              mode="multiple"
              :options="available_roles"
              :closeOnSelect="false"
              :multipleLabel="multiSelectLabel"
              :hideSelected="false"
            ></Multiselect>
          </div>
        </div>
        <div class="field column is-4" v-if="type === 'admin'">
          <label class="label">{{ $t("members.extra") }}</label>
          <div class="control is-expanded">
            <input class="input" type="text" v-model="current_user.extra" />
          </div>
        </div>
        <div class="field column is-12" v-if="type === 'admin'">
          <label class="label">{{ $t("members.musician") }}</label>
          <o-switch v-model="musicianSwitch" variant="music">
            {{ musicianSwitch ? $t("general.yes") : $t("general.no") }}
          </o-switch>
          <p class="help">{{ $t("members.musicianHelp") }}</p>
        </div>
        <div class="column is-12" v-else-if="current_user.musician === 1">
          <span class="tag is-music is-medium">
            <span class="icon is-small">
              <i class="fas fa-music"></i>
            </span>
            <span>{{ $t("members.musician") }}</span>
          </span>
        </div>
        <!-- Leaders of the musicians: there can be several. Only admins set it. -->
        <div class="field column is-12" v-if="type === 'admin'">
          <label class="label">{{ $t("members.musicLead") }}</label>
          <o-switch v-model="musicLeadSwitch" variant="music">
            {{ musicLeadSwitch ? $t("general.yes") : $t("general.no") }}
          </o-switch>
          <p class="help">{{ $t("members.musicLeadHelp") }}</p>
        </div>
        <div class="column is-12" v-else-if="current_user.musicLead === 1">
          <span class="tag is-music is-medium">
            <span class="icon is-small">
              <i class="fas fa-music"></i>
            </span>
            <span>{{ $t("members.musicLead") }}</span>
          </span>
        </div>
        <!-- Shirt of the colla: not everybody has one. Only admins note it. -->
        <div class="field column is-6" v-if="type === 'admin'">
          <label class="label">{{ $t("members.shirtSize") }}</label>
          <div class="control">
            <div class="select is-fullwidth">
              <select v-model.number="current_user.shirtSize">
                <option :value="0">{{ $t("members.shirtSizeNone") }}</option>
                <option v-for="size in shirtSizes" :key="size" :value="size">
                  {{ size }}
                </option>
              </select>
            </div>
          </div>
        </div>
        <div class="field column is-6" v-if="type === 'admin'">
          <label class="label">{{ $t("members.shirtSince") }}</label>
          <div class="control">
            <input
              class="input"
              type="date"
              :max="today"
              v-model="current_user.shirtSince"
            />
          </div>
          <p class="help">{{ $t("members.shirtHelp") }}</p>
        </div>
        <div class="column is-12" v-else-if="shirtSummary">
          <span class="icon is-small">
            <i class="fas fa-tshirt"></i>
          </span>
          <span>{{ shirtSummary }}</span>
        </div>
        <div
          class="column is-12"
          v-if="type === 'admin' && current_user.status"
        >
          <label class="label">{{ $t("members.status") }}</label>
          <o-switch
            v-if="current_user.uuid && canToggleStatus"
            v-model="statusActive"
            variant="success"
            :disabled="updating"
          >
            {{
              statusActive
                ? $t("members.activeStatus")
                : $t("members.pausedStatus")
            }}
          </o-switch>
          <span
            v-else
            class="tag is-medium"
            v-bind:class="{
              'is-success': current_user.status === 'active',
              'is-info': current_user.status === 'created',
              'is-warning': current_user.status === 'paused',
              'is-danger': current_user.status === 'deleted',
            }"
            v-text="$t(`members.${current_user.status}Status`)"
          ></span>
        </div>
        <div class="field is-horizontal column">
          <div class="field-body">
            <div class="field">
              <p class="control">
                <button
                  type="submit"
                  class="button is-danger"
                  @click.prevent="memberDelete"
                  v-if="current_user.uuid"
                >
                  {{ $t("members.deleteButton") }}
                </button>
              </p>
            </div>
            <div class="field">
              <p class="control">
                <button
                  type="submit"
                  class="button is-info"
                  @click.prevent="memberEdit"
                  v-if="actionLabel === 'update'"
                >
                  {{ $t("members.updateButton") }}
                </button>
                <button
                  type="submit"
                  class="button is-info"
                  @click.prevent="memberEdit"
                  v-if="actionLabel === 'create'"
                >
                  {{ $t("members.createButton") }}
                </button>
              </p>
            </div>
            <div class="field">
              <p class="control">
                <button
                  type="submit"
                  class="button is-warning"
                  @click.prevent="resendEmail"
                  v-if="current_user.uuid && this.type === 'admin'"
                >
                  {{ $t("members.emailButton") }}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
      <hr />
      <div>
        <span class="required"></span>
        {{ $t("general.requiredFields") }}
      </div>
    </template>
    <p class="title is-3" v-else>
      {{ current_user.firstName }} {{ current_user.lastName }}
    </p>
  </div>
</template>

<script>
import { mapGetters, mapActions } from "vuex";
import Multiselect from "@vueform/multiselect";
import "@vueform/multiselect/themes/default.css";

export default {
  components: {
    Multiselect,
  },
  name: "edit-profile-form",
  props: {
    user: Object,
  },
  computed: {
    ...mapGetters(["uuid", "type"]),
    actionLabel: function () {
      return this.user.uuid ? "update" : "create";
    },
    canEdit: function () {
      return this.type === "admin" || this.current_user.uuid === this.uuid;
    },
    canToggleStatus: function () {
      return (
        this.current_user.status === "active" ||
        this.current_user.status === "paused"
      );
    },
    statusActive: {
      get: function () {
        return this.current_user.status === "active";
      },
      set: function (value) {
        this.toggleStatus(value ? "active" : "paused");
      },
    },
    // Sizes of the shirts of the colla: even numbers from 28 to 44.
    shirtSizes: function () {
      const sizes = [];
      for (let size = 28; size <= 44; size += 2) {
        sizes.push(size);
      }
      return sizes;
    },
    // Today as the value of an <input type="date">, in local time: a member
    // cannot have their shirt since a day to come.
    today: function () {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      return (
        now.getFullYear() +
        "-" +
        pad(now.getMonth() + 1) +
        "-" +
        pad(now.getDate())
      );
    },
    // What a member reads about their own shirt, or "" when nothing is noted.
    shirtSummary: function () {
      const parts = [];
      if (this.current_user.shirtSize) {
        parts.push(
          this.$t("members.shirtSizeValue", {
            size: this.current_user.shirtSize,
          })
        );
      }
      const since = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
        this.current_user.shirtSince || ""
      );
      if (since) {
        // Built from its parts: new Date("2019-06-24") is UTC midnight, which
        // is the day before in Montréal.
        const day = new Date(since[1], since[2] - 1, since[3]);
        const locale = this.$i18n.locale === "cat" ? "ca" : this.$i18n.locale;
        parts.push(
          this.$t("members.shirtSinceValue", {
            date: day.toLocaleDateString(locale, {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          })
        );
      }
      if (parts.length === 0) {
        return "";
      }
      return this.$t("members.shirtSummary", { details: parts.join(", ") });
    },
    musicianSwitch: {
      get: function () {
        return this.current_user.musician === 1;
      },
      set: function (value) {
        this.current_user.musician = value ? 1 : 0;
      },
    },
    musicLeadSwitch: {
      get: function () {
        return this.current_user.musicLead === 1;
      },
      set: function (value) {
        this.current_user.musicLead = value ? 1 : 0;
      },
    },
    current_user: {
      get: function () {
        return this.user;
      },
      set: function (newUuid) {
        this.current_user.uuid = newUuid;
      },
    },
    heightDisplayed: {
      get: function () {
        let height;
        if (this.height_unit === "ft") {
          let inches = Math.round(
            (parseInt(this.current_user.height) / 2.54) % 12
          );
          let feet = Math.floor(parseInt(this.current_user.height) / 2.54 / 12);
          if (inches === 12) {
            feet += 1;
            inches = "";
          }
          if (!isNaN(inches) && !isNaN(feet)) {
            height = feet + "'" + inches;
            return height;
          }
        } else {
          height = parseFloat(this.current_user.height);
        }
        if (!isNaN(height)) {
          return Math.round(height);
        }
        return null;
      },
      set: function (height) {
        let heightToSave;
        if (this.height_unit === "ft") {
          const heightParsed = height.split("'", 2);
          const feet = parseFloat(heightParsed[0]);
          let inches = parseFloat(heightParsed[1]);
          if (isNaN(inches)) {
            inches = 0;
          }
          if (!isNaN(feet)) {
            heightToSave = feet * 2.54 * 12 + inches * 2.54;
            this.current_user.height = heightToSave.toFixed(2);
          }
        } else {
          heightToSave = parseFloat(height);
          if (!isNaN(heightToSave)) {
            this.current_user.height = heightToSave.toFixed(2);
          }
        }
        if (isNaN(heightToSave)) {
          this.current_user.height = "";
        }
      },
    },
    weightDisplayed: {
      get: function () {
        let weight;
        if (this.weight_unit === "lb") {
          weight = parseFloat(this.current_user.weight) * 2.205;
        } else {
          weight = parseFloat(this.current_user.weight);
        }
        if (weight !== "undefined" && !isNaN(weight)) {
          return Math.round(weight);
        }
        return null;
      },
      set: function (weight) {
        let weightToSave = parseFloat(weight);
        if (!isNaN(weightToSave)) {
          if (this.weight_unit === "lb") {
            weightToSave /= 2.205;
            if (!isNaN(weightToSave)) {
              this.current_user.weight = weightToSave.toFixed(2);
            }
          } else {
            this.current_user.weight = weightToSave.toFixed(2);
          }
        }
      },
    },
  },
  data() {
    return {
      updating: false,
      available_roles: [],
      height_unit: "cm",
      weight_unit: "kg",
    };
  },
  mounted() {
    const self = this;
    this.getRoles().then(function (response) {
      self.available_roles = response.data.sort();
    });
  },
  methods: {
    ...mapActions({
      resendEmaiCall: "members/resendEmail",
      getRoles: "members/getRoles",
      setMemberStatusCall: "members/setMemberStatus",
    }),
    toggleStatus(status) {
      const self = this;
      const previousStatus = this.current_user.status;
      if (status === previousStatus) {
        return;
      }
      self.updating = true;
      self.current_user.status = status;
      this.setMemberStatusCall({ uuid: this.current_user.uuid, status })
        .then(function () {
          self.updating = false;
          self.$root.$notifyOK(self.$t("general.notifySuccess"));
        })
        .catch(function (error) {
          self.updating = false;
          self.current_user.status = previousStatus;
          self.$root.$notifyNOK(self.$t("general.notifyFailure"));
          console.log(error);
        });
    },
    heightExemple() {
      return this.height_unit === "cm"
        ? this.$t("members.exempleCM")
        : this.$t("members.exempleFT");
    },
    weightExemple() {
      return this.weight_unit === "kg"
        ? this.$t("members.exempleKG")
        : this.$t("members.exempleLB");
    },
    resendEmail() {
      const self = this;
      self.updating = true;
      this.resendEmaiCall(this.current_user.uuid)
        .then(function () {
          self.updating = false;
          self.$root.$notifyOK(self.$t("general.notifySuccess"));
        })
        .catch(function (error) {
          self.updating = false;
          self.$root.$notifyNOK(self.$t("general.notifyFailure"));
          console.log(error);
        });
    },
    memberEdit() {
      this.$emit("editUser", this.current_user);
    },
    memberDelete() {
      this.$emit("deleteUser", this.current_user);
    },
    multiSelectLabel(options) {
      return options
        .map((option) => {
          return option.value;
        })
        .sort()
        .join(", ");
    },
  },
};
</script>
