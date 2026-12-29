<template>
  <div class="dues-info">
    <p class="title is-4">{{ $t("duesInfo.title") }}</p>
    <p>{{ $t("duesInfo.intro") }}</p>
    <p class="mb-3">{{ $t("duesInfo.purpose") }}</p>
    <p class="dues-info-total mb-4" v-if="collections.length">
      {{ $t("duesInfo.totalBefore") }}
      <strong>{{ formatAmount(total) }}</strong> {{ $t("duesInfo.totalAfter") }}
    </p>

    <div class="dues-info-cards" v-if="cards.length">
      <div
        v-for="c in cards"
        :key="c.uuid"
        class="dues-info-card"
        :class="['is-' + c.kind, { 'is-next': c.isNext }]"
      >
        <span v-if="c.icon" class="dues-info-icon" aria-hidden="true">
          <i class="fa" :class="c.icon"></i>
        </span>
        <p class="dues-info-name">{{ $t(c.name) }}</p>
        <p class="dues-info-amount">{{ formatAmount(c.amount) }}</p>
        <p class="is-size-7">{{ formatDate(c.dueDate) }}</p>
        <span v-if="c.tag" class="tag mt-2" :class="c.tagClass">{{
          $t(c.tag)
        }}</span>
      </div>
    </div>
    <div class="notification is-light" v-else-if="loaded">
      {{ $t("duesInfo.noCollections") }}
    </div>

    <div class="box">
      <p class="title is-5">{{ $t("duesInfo.newTitle") }}</p>
      <p>
        {{
          cercle
            ? $t("duesInfo.newText", { amount: formatAmount(cercle.amount) })
            : $t("duesInfo.newTextNoAmount")
        }}
      </p>
      <p class="mt-3" v-if="cercleUrl">
        <a
          class="button is-info is-light dues-info-join"
          :href="cercleUrl"
          target="_blank"
          rel="noopener noreferrer"
          >{{ $t("dues.cercleJoin") }}</a
        >
      </p>
    </div>

    <div class="box">
      <p class="title is-5">{{ $t("duesInfo.cercleTitle") }}</p>
      <p class="mb-3">{{ $t("duesInfo.cercleAbout") }}</p>
      <p class="mb-3">{{ $t("duesInfo.cercleText") }}</p>
      <p>
        <a :href="cercleSite" target="_blank" rel="noopener noreferrer">{{
          $t("duesInfo.cercleSite")
        }}</a>
      </p>
    </div>

    <div class="box">
      <p class="title is-5">{{ $t("duesInfo.howTitle") }}</p>
      <div class="mb-3" v-if="interacEmail">
        <p>{{ $t("duesInfo.howInterac") }}</p>
        <div class="dues-info-interac">
          <strong>{{ interacEmail }}</strong>
          <button
            v-if="canCopy"
            type="button"
            class="button is-small"
            aria-live="polite"
            @click="copyEmail"
          >
            {{ copied ? $t("duesInfo.copied") : $t("duesInfo.copy") }}
          </button>
        </div>
        <p>{{ $t("duesInfo.howMessage") }}</p>
      </div>
      <p>
        {{
          interacEmail
            ? $t("duesInfo.howInPerson")
            : $t("duesInfo.howNoInterac")
        }}
      </p>
      <p class="dues-info-year" v-if="collaTotal > 0">
        {{ $t("duesInfo.yearText", { amount: formatAmount(collaTotal) }) }}
      </p>
    </div>

    <p>{{ $t("duesInfo.whoText") }}</p>
  </div>
</template>

<script>
import { mapActions, mapGetters } from "vuex";
import duesHelper from "../api/duesHelper";

// The website of the Cercle culturel catalan du Québec. The page where one
// joins is a setting of the dues.
const CERCLE_SITE = "https://www.ccquebec.cat";

// The Cercle has no icon: a maple leaf looks like the emblem of Canada.
const ICONS = {
  winter: "fa-snowflake",
  spring: "fa-seedling",
  summer: "fa-sun",
};

export default {
  name: "dues-info-view",
  data() {
    return {
      season: duesHelper.currentSeason(),
      collections: [],
      // The dues of the connected member. Empty for those who pay none.
      dues: [],
      firstVisit: 0,
      interacEmail: "",
      cercleUrl: "",
      cercleSite: CERCLE_SITE,
      loaded: false,
      copied: false,
      canCopy: Boolean(navigator.clipboard),
    };
  },
  computed: {
    ...mapGetters(["uuid", "type"]),
    // All four collections of the season.
    total() {
      return this.collections.reduce((sum, c) => sum + c.amount, 0);
    },
    // The three dues of the colla, for those who pay the year at once.
    collaTotal() {
      return duesHelper.collaTotal(this.collections);
    },
    cercle() {
      return this.collections.find((c) => c.kind === "cercle") || null;
    },
    // The collections, each with where the member stands. The next one stands
    // out, unless the member has already settled it.
    cards() {
      const now = Date.now() / 1000;
      const next = this.collections
        .filter((c) => c.dueDate > now)
        .sort((a, b) => a.dueDate - b.dueDate)[0];
      return this.collections.map((c) => {
        const status = this.statusOf(c);
        const isNext = c === next && (!status || status === "upcoming");
        const card = { ...c, icon: ICONS[c.kind], isNext, tag: "" };
        // The full name: a newcomer does not know what "Cercle" stands for.
        card.name =
          c.kind === "cercle"
            ? "duesInfo.cercleCard"
            : "dues.kindsShort." + c.kind;
        if (isNext) {
          card.tag = "duesInfo.next";
          card.tagClass = "is-info";
        } else if (status) {
          card.tag = "dues.status." + status;
          card.tagClass = duesHelper.statusClass(status);
        }
        return card;
      });
    },
  },
  mounted() {
    const self = this;
    this.getCollections(this.season)
      .then(function (response) {
        self.collections = response.data || [];
      })
      .catch((error) => console.log(error))
      .finally(function () {
        self.loaded = true;
      });
    this.getSettings()
      .then(function (response) {
        self.interacEmail = (response.data || {}).interacEmail || "";
        self.cercleUrl = (response.data || {}).cercleUrl || "";
      })
      .catch((error) => console.log(error));
    this.loadOwnDues();
  },
  methods: {
    ...mapActions({
      getCollections: "dues/getCollections",
      getSettings: "dues/getSettings",
      getMemberDues: "dues/getMemberDues",
      getMemberAttendance: "dues/getMemberAttendance",
    }),
    // Dues are for regular members and admins. Without an answer, the cards
    // are shown without a status. Both answers are needed: the first visit
    // tells what is to pay from what was collected before the member came.
    loadOwnDues() {
      if (!this.uuid || !["member", "admin"].includes(this.type)) {
        return;
      }
      const self = this;
      Promise.all([
        this.getMemberDues(this.uuid),
        this.getMemberAttendance(this.uuid),
      ])
        .then(function ([dues, attendance]) {
          self.firstVisit = (attendance.data || {}).firstVisit || 0;
          self.dues = dues.data || [];
        })
        .catch((error) => console.log(error));
    },
    statusOf(collection) {
      const due = this.dues.find((d) => d.collection.uuid === collection.uuid);
      return due
        ? duesHelper.displayStatus(due.status, collection, this.firstVisit)
        : "";
    },
    copyEmail() {
      const self = this;
      navigator.clipboard
        .writeText(this.interacEmail)
        .then(function () {
          self.copied = true;
          setTimeout(function () {
            self.copied = false;
          }, 2000);
        })
        .catch((error) => console.log(error));
    },
    formatAmount(cents) {
      return duesHelper.formatAmount(cents, this.$i18n.locale);
    },
    formatDate(timestamp) {
      return duesHelper.formatDate(timestamp, this.$i18n.locale);
    },
  },
};
</script>

<style scoped>
.dues-info {
  max-width: 800px;
}
.dues-info-total strong {
  font-size: 1.75rem;
  line-height: 1.2;
  white-space: nowrap;
}
.dues-info-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}
@media screen and (min-width: 769px) {
  .dues-info-cards {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.dues-info-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border: 2px solid transparent;
  border-radius: 12px;
  padding: 0.75rem;
}
.dues-info-card.is-next {
  border-color: currentColor;
}
.dues-info-card.is-cercle {
  background-color: #fdeadd;
  color: #8a3a0c;
}
.dues-info-card.is-winter {
  background-color: #e4f0fc;
  color: #0c447c;
}
.dues-info-card.is-spring {
  background-color: #e6f4de;
  color: #27500a;
}
.dues-info-card.is-summer {
  background-color: #fef2cc;
  color: #684400;
}
.dues-info-icon {
  display: block;
  font-size: 1.5rem;
  line-height: 1;
  height: 1.5rem;
  margin-bottom: 0.5rem;
}
/* The names take one or two lines: the amounts stay aligned. */
.dues-info-name {
  flex-grow: 1;
  font-weight: 600;
  line-height: 1.3;
}
.dues-info-amount {
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}
.dues-info-interac {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  margin: 0.25rem 0 0.5rem;
}
.dues-info-interac strong {
  overflow-wrap: anywhere;
}
.dues-info-join {
  height: auto;
  white-space: normal;
}
.dues-info-year {
  border-top: 1px solid #dbdbdb;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
}
</style>
