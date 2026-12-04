<template>
  <div>
    <p class="title is-5">{{ $t("reports.title") }}</p>

    <div class="box">
      <p class="subtitle is-6 has-text-weight-bold mb-2">
        {{ $t("reports.lastPractices.title") }}
      </p>
      <p class="help mb-4">{{ $t("reports.lastPractices.help") }}</p>

      <p v-if="loading">{{ $t("reports.loading") }}</p>
      <p v-else-if="years.length === 0">
        {{ $t("reports.lastPractices.empty") }}
      </p>

      <details
        v-for="year in years"
        :key="year.year"
        class="report-year"
        :open="year.year === openYear"
      >
        <summary>
          <span class="has-text-weight-bold">{{ year.year }}</span>
          <span class="tag is-rounded is-primary ml-2">
            {{ $t("reports.lastPractices.count", { count: year.count }) }}
          </span>
          <span
            v-if="year.source !== 'presence'"
            class="tag is-rounded is-warning is-light ml-1"
          >
            {{ $t("reports.lastPractices.source." + year.source) }}
          </span>
          <br />
          <span class="is-size-7 has-text-grey">
            {{ year.eventName }} — {{ formatDate(year.startDate) }}
          </span>
        </summary>

        <p v-if="year.source === 'answers'" class="help mt-2">
          {{ $t("reports.lastPractices.answersHelp") }}
        </p>
        <ul class="report-members">
          <li v-for="member in year.members" :key="member.uuid">
            <template v-if="member.status === 'purged'">
              <span class="is-italic has-text-grey">
                {{ $t("castells.formerMember") }}
              </span>
            </template>
            <template v-else>
              <router-link
                :to="{ name: 'MemberEdit', params: { uuid: member.uuid } }"
                >{{ member.firstName }} {{ member.lastName }}</router-link
              >
              <span
                v-if="member.status === 'deleted'"
                class="is-size-7 has-text-grey ml-1"
                >({{ $t("members.deletedStatus") }})</span
              >
            </template>
            <span
              v-if="member.type === 'canalla' || member.type === 'guest'"
              class="tag is-light is-small ml-1"
              >{{ $t("members." + member.type + "Type") }}</span
            >
          </li>
        </ul>
      </details>
    </div>
  </div>
</template>

<script>
import { mapGetters } from "vuex";
import api from "../api/castellers";

export default {
  data() {
    return {
      loading: true,
      years: [],
    };
  },
  computed: {
    ...mapGetters(["type"]),
    openYear() {
      return this.years.length > 0 ? this.years[0].year : null;
    },
  },
  mounted() {
    if (this.type !== "admin") {
      this.$router.push({ name: "Events" });
      return;
    }
    this.load();
  },
  methods: {
    async load() {
      try {
        const response = await api.getLastPracticesReport();
        this.years = response.data || [];
      } catch (error) {
        this.$root.$notifyNOK(this.$t("general.notifyFailure"));
        console.log(error);
      } finally {
        this.loading = false;
      }
    },
    formatDate(unixSeconds) {
      const locale = this.$i18n.locale === "cat" ? "ca" : this.$i18n.locale;
      return new Date(unixSeconds * 1000).toLocaleDateString(locale, {
        timeZone: "America/Montreal",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    },
  },
};
</script>

<style scoped>
.report-year {
  border-top: 1px solid #ededed;
  padding: 0.75rem 0;
}
.report-year summary {
  cursor: pointer;
}
.report-members {
  margin: 0.5rem 0 0 1.5rem;
  list-style: disc;
}
</style>
