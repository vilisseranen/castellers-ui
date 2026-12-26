<template>
  <div class="dues-info">
    <p class="title is-4">{{ $t("duesInfo.title") }}</p>
    <p class="dues-info-total" v-if="collections.length">
      <strong>{{ formatAmount(total) }}</strong> {{ $t("duesInfo.totalHelp") }}
    </p>
    <p class="mb-4">{{ $t("duesInfo.purpose") }}</p>

    <div class="dues-info-cards" v-if="cards.length">
      <div
        v-for="c in cards"
        :key="c.uuid"
        class="dues-info-card"
        :class="['is-' + c.kind, { 'is-next': c.isNext }]"
      >
        <span class="dues-info-icon" aria-hidden="true">
          <svg v-if="c.kind === 'cercle'" viewBox="0 0 512 512">
            <path fill="currentColor" :d="mapleLeaf" />
          </svg>
          <i v-else class="fa" :class="c.icon"></i>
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

const ICONS = {
  winter: "fa-snowflake",
  spring: "fa-seedling",
  summer: "fa-sun",
};

// canadian-maple-leaf, Font Awesome Free 7.3.1 by @fontawesome
// (https://fontawesome.com/license/free, CC BY 4.0). It belongs to the brand
// icons: drawn here, the app does not load that whole font for one icon.
const MAPLE_LEAF =
  "M383.8 351.7c2.5-2.5 105.2-92.4 105.2-92.4l-17.5-7.5c-10-4.9-7.4-11.5-5-17.4 2.4-7.6 20.1-67.3 20.1-67.3s-47.7 10-57.7 12.5c-7.5 2.4-10-2.5-12.5-7.5s-15-32.4-15-32.4-52.6 59.9-55.1 62.3c-10 7.5-20.1 0-17.6-10 0-10 27.6-129.6 27.6-129.6s-30.1 17.4-40.1 22.4c-7.5 5-12.6 5-17.6-5-5.1-7.5-42.7-79.8-42.7-79.8s-37.5 72.3-42.5 79.8c-5 10-10 10-17.6 5-10-5-40.1-22.4-40.1-22.4S183.3 182 183.3 192c2.5 10-7.5 17.5-17.6 10-2.5-2.5-55.1-62.3-55.1-62.3s-12.5 27.3-15 32.3-5 9.9-12.5 7.5C73 177 25.4 167 25.4 167S43 226.7 45.5 234.3c2.4 6 5 12.5-5 17.4L23 259.3s102.6 89.9 105.2 92.4c5.1 5 10 7.5 5.1 22.5-5.1 15-10.1 35.1-10.1 35.1s95.2-20.1 105.3-22.6c8.7-.9 18.3 2.5 18.3 12.5S241 512 241 512l30 0s-5.8-102.7-5.8-112.8 9.5-13.4 18.4-12.5c10 2.5 105.2 22.6 105.2 22.6s-5-20.1-10-35.1 0-17.5 5-22.5z";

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
      mapleLeaf: MAPLE_LEAF,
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
  font-size: 2.25rem;
  line-height: 1.2;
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
.dues-info-icon svg {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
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
