<template>
  <div>
    <p class="title is-5">{{ $t("reports.title") }}</p>

    <div class="field is-grouped is-grouped-multiline">
      <div class="control">
        <div class="select">
          <select v-model="selected" :aria-label="$t('reports.choose')">
            <option v-for="id in reportIds" :key="id" :value="id">
              {{ $t("reports." + id + ".title") }}
            </option>
          </select>
        </div>
      </div>
      <div class="control" v-if="report && report.period === 'year' && ctx">
        <div class="select">
          <select v-model.number="year" :aria-label="$t('reports.year')">
            <option v-for="y in ctx.years" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>
      </div>
      <div class="control" v-if="report && report.member && ctx">
        <div class="select">
          <select v-model="kind" :aria-label="$t('reports.kind')">
            <option v-for="k in kinds" :key="k" :value="k">
              {{ $t("reports.kinds." + k) }}
            </option>
          </select>
        </div>
      </div>
      <div
        class="control is-expanded report-member"
        v-if="report && report.member && ctx"
      >
        <Multiselect
          v-model="member"
          mode="single"
          :options="memberOptions"
          :searchable="true"
          :canClear="true"
          :placeholder="$t('reports.chooseMember')"
          :noResultsText="$t('reports.nothing')"
          :aria-label="$t('reports.member')"
        ></Multiselect>
      </div>
      <div class="control" v-if="report && report.period === 'season' && ctx">
        <div class="select">
          <select v-model.number="season" :aria-label="$t('dues.season')">
            <option v-for="s in ctx.seasons" :key="s" :value="s">
              {{ s }}–{{ s + 1 }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- Last practice of each year -->
    <div class="box" v-if="selected === 'lastPractices'">
      <p class="help mb-4">{{ $t("reports.lastPractices.help") }}</p>

      <p v-if="loadingYears">{{ $t("reports.loading") }}</p>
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
            {{ year.eventName }} — {{ formatDate(year.startDate, true) }}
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

    <!-- Reports computed from the raw data -->
    <div class="box" v-else-if="report">
      <p class="help mb-4">{{ $t("reports." + selected + ".help") }}</p>
      <p v-if="!ctx">{{ $t("reports.loading") }}</p>
      <template v-else>
        <p v-if="result.note" class="notification is-light is-size-7 py-2">
          {{ $t(result.note) }}
        </p>

        <div class="report-tiles" v-if="result.summary.length">
          <div class="report-tile" v-for="s in result.summary" :key="s.key">
            <p class="is-size-4 has-text-weight-bold">{{ s.value }}</p>
            <p class="is-size-7 has-text-grey">
              {{ $t("reports.sum." + s.key) }}
            </p>
          </div>
        </div>

        <div v-if="result.chart" class="mt-4">
          <p class="has-text-weight-bold mb-2">
            {{ $t("reports.chart.title") }}
          </p>
          <div class="report-chart" role="img" :aria-label="chartLabel">
            <div
              v-for="m in result.chart.months"
              :key="m.month"
              class="report-chart-month"
              :class="m.state ? 'is-' + m.state : ''"
            >
              <span class="report-chart-count">
                <template v-if="m.events > 0"
                  ><b>{{ m.came }}</b
                  ><br />/{{ m.events }}</template
                >
              </span>
              <div class="report-chart-area">
                <span
                  class="report-chart-events"
                  :style="{ height: chartHeight(m.events) }"
                ></span>
                <span
                  class="report-chart-came"
                  :style="{ height: chartHeight(m.came - m.assumed) }"
                ></span>
                <span
                  class="report-chart-assumed"
                  :style="{
                    height: chartHeight(m.assumed),
                    bottom: chartHeight(m.came - m.assumed),
                  }"
                ></span>
              </div>
              <span class="report-chart-label">{{
                monthInitial(m.month)
              }}</span>
            </div>
          </div>
          <div class="report-legend is-size-7">
            <span
              ><i class="report-swatch is-events"></i
              >{{ $t("reports.chart.events") }}</span
            >
            <span
              ><i class="report-swatch is-came"></i
              >{{ $t("reports.chart.came") }}</span
            >
            <span
              ><i class="report-swatch is-assumed"></i
              >{{ $t("reports.chart.assumed") }}</span
            >
          </div>
          <p v-if="result.chart.firstVisit" class="help">
            {{
              $t("reports.chart.firstVisit", {
                date: formatDate(result.chart.firstVisit),
              })
            }}
          </p>
        </div>

        <div v-for="table in result.tables" :key="table.key" class="mt-4">
          <p class="has-text-weight-bold mb-2">
            {{ $t("reports.tables." + table.key) }}
            <span class="has-text-grey has-text-weight-normal"
              >({{ table.rows.length }})</span
            >
          </p>
          <p v-if="table.rows.length === 0" class="has-text-grey is-size-7">
            {{ $t("reports.nothing") }}
          </p>
          <div v-else class="table-container">
            <table class="table is-narrow is-striped is-fullwidth is-size-7">
              <thead>
                <tr>
                  <th v-for="col in table.columns" :key="col.key">
                    {{ col.label || $t("reports.col." + col.key) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, i) in table.rows" :key="i">
                  <td v-for="col in table.columns" :key="col.key">
                    <template v-if="col.kind === 'member'">
                      <span
                        v-if="row.member.status === 'purged'"
                        class="is-italic has-text-grey"
                        >{{ $t("castells.formerMember") }}</span
                      >
                      <router-link
                        v-else
                        :to="{
                          name: 'MemberEdit',
                          params: { uuid: row.member.uuid },
                        }"
                        >{{ row.member.firstName }}
                        {{ row.member.lastName }}</router-link
                      >
                      <span
                        v-if="row.member.status === 'deleted'"
                        class="has-text-grey"
                      >
                        ({{ $t("members.deletedStatus") }})</span
                      >
                    </template>
                    <template v-else-if="col.kind === 'date'">
                      {{ row[col.key] ? formatDate(row[col.key]) : "" }}
                    </template>
                    <template v-else-if="col.kind === 'month'">
                      {{ formatMonth(row[col.key]) }}
                    </template>
                    <template v-else-if="col.kind === 'percent'">
                      {{ row[col.key] === null ? "–" : row[col.key] + " %" }}
                    </template>
                    <template v-else-if="col.kind === 'bar'">
                      <div class="report-bar">
                        <span
                          class="report-bar-fill"
                          :style="{
                            width: barWidth(row[col.key]),
                          }"
                        ></span>
                        <span class="report-bar-value">{{
                          row[col.key].value
                        }}</span>
                      </div>
                    </template>
                    <template v-else-if="col.kind === 'tags'">
                      <span
                        v-for="tag in [].concat(row[col.key] || [])"
                        :key="tag"
                        class="tag is-light"
                        :class="tagClass(tag)"
                        >{{ $t("reports.tags." + tag) }}</span
                      >
                    </template>
                    <template v-else-if="col.kind === 'eventType'">
                      {{ $t("events." + row[col.key] + "Type") }}
                    </template>
                    <template v-else-if="col.kind === 'duesKind'">
                      {{ $t("dues.kindsShort." + row[col.key]) }}
                    </template>
                    <template v-else-if="col.kind === 'duesKinds'">
                      <span
                        v-for="kind in row[col.key]"
                        :key="kind"
                        class="tag is-warning is-light mr-1"
                        >{{ $t("dues.kindsShort." + kind) }}</span
                      >
                    </template>
                    <template v-else>{{ row[col.key] }}</template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script>
import { mapGetters } from "vuex";
import api from "../api/castellers";
import Multiselect from "@vueform/multiselect";
import "@vueform/multiselect/themes/default.css";
import {
  REPORTS,
  MEMBER_YEAR_KINDS,
  memberChoices,
  prepare,
  seasonOf,
  yearOf,
} from "../api/reports";

const STORAGE_KEY = "amunt.reports.selected";

export default {
  components: { Multiselect },
  data() {
    let selected = "tohu";
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) selected = saved;
    } catch {
      // Storage may be unavailable: keep the default.
    }
    return {
      selected,
      season: seasonOf(Date.now() / 1000),
      year: yearOf(Date.now() / 1000),
      loadingYears: true,
      years: [],
      ctx: null,
      member: null,
      kind: "all",
      kinds: MEMBER_YEAR_KINDS,
    };
  },
  computed: {
    ...mapGetters(["type"]),
    reportIds() {
      return [...REPORTS.map((r) => r.id), "lastPractices"];
    },
    report() {
      return REPORTS.find((r) => r.id === this.selected) || null;
    },
    result() {
      if (!this.ctx || !this.report) return { summary: [], tables: [] };
      return this.report.compute(
        this.ctx,
        this.report.period === "year" ? this.year : this.season,
        { member: this.member, kind: this.kind }
      );
    },
    memberOptions() {
      if (!this.ctx) return [];
      return memberChoices(this.ctx).map((m) => ({
        value: m.uuid,
        label:
          m.firstName +
          " " +
          m.lastName +
          (m.status === "deleted"
            ? " (" + this.$t("members.deletedStatus") + ")"
            : ""),
      }));
    },
    chartLabel() {
      if (!this.result.chart) return "";
      return this.result.chart.months
        .filter((m) => m.events > 0)
        .map((m) => this.formatMonth(m.month) + " : " + m.came + "/" + m.events)
        .join(", ");
    },
    openYear() {
      return this.years.length > 0 ? this.years[0].year : null;
    },
  },
  watch: {
    selected(value) {
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch {
        // Not remembered: no harm.
      }
    },
  },
  mounted() {
    if (this.type !== "admin") {
      this.$router.push({ name: "Events" });
      return;
    }
    if (!this.reportIds.includes(this.selected)) this.selected = "tohu";
    this.loadYears();
    this.loadData();
  },
  methods: {
    async loadYears() {
      try {
        const response = await api.getLastPracticesReport();
        this.years = response.data || [];
      } catch (error) {
        this.$root.$notifyNOK(this.$t("general.notifyFailure"));
        console.log(error);
      } finally {
        this.loadingYears = false;
      }
    },
    async loadData() {
      try {
        const response = await api.getReportData();
        this.ctx = prepare(response.data || {});
      } catch (error) {
        this.$root.$notifyNOK(this.$t("general.notifyFailure"));
        console.log(error);
      }
    },
    locale() {
      return this.$i18n.locale === "cat" ? "ca" : this.$i18n.locale;
    },
    formatDate(unixSeconds, long = false) {
      const options = long
        ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
        : { day: "numeric", month: "short", year: "numeric" };
      return new Date(unixSeconds * 1000).toLocaleDateString(this.locale(), {
        timeZone: "America/Montreal",
        ...options,
      });
    },
    formatMonth(key) {
      const [year, month] = key.split("-").map(Number);
      return new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString(
        this.locale(),
        { timeZone: "UTC", month: "long", year: "numeric" }
      );
    },
    monthInitial(key) {
      const [year, month] = key.split("-").map(Number);
      return new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString(
        this.locale(),
        { timeZone: "UTC", month: "narrow" }
      );
    },
    chartHeight(value) {
      const max = this.result.chart ? this.result.chart.max : 1;
      return Math.round((100 * Math.max(0, value)) / max) + "%";
    },
    barWidth(cell) {
      return cell.max > 0
        ? Math.round((100 * cell.value) / cell.max) + "%"
        : "0";
    },
    tagClass(tag) {
      if (tag === "yes") return "is-success";
      if (tag === "no" || tag === "answers") return "is-warning";
      return "";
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
.report-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.5rem;
}
.report-tile {
  border: 1px solid #ededed;
  border-radius: 6px;
  padding: 0.5rem 0.75rem;
}
.report-bar {
  position: relative;
  min-width: 5rem;
  height: 1.25rem;
}
.report-bar-fill {
  position: absolute;
  left: 0;
  top: 0.2rem;
  bottom: 0.2rem;
  background: hsl(171, 100%, 41%);
  opacity: 0.35;
  border-radius: 3px;
}
.report-bar-value {
  position: relative;
  padding-left: 0.25rem;
  font-weight: 600;
}
.report-member {
  min-width: 14rem;
}
.report-chart {
  display: flex;
  gap: 2px;
  align-items: stretch;
}
.report-chart-month {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.report-chart-count {
  font-size: 0.65rem;
  line-height: 1.1;
  text-align: center;
  height: 1.6rem;
}
.report-chart-area {
  position: relative;
  width: 100%;
  max-width: 2.5rem;
  height: 7rem;
  border-bottom: 1px solid #dbdbdb;
}
.report-chart-area > span {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 3px 3px 0 0;
}
.report-chart-events {
  background: #ededed;
}
.report-chart-came {
  background: hsl(171, 100%, 41%);
  left: 20% !important;
  right: 20% !important;
}
.report-chart-assumed {
  left: 20% !important;
  right: 20% !important;
  background: repeating-linear-gradient(
    45deg,
    hsl(171, 100%, 41%) 0 3px,
    hsla(171, 100%, 41%, 0.25) 3px 6px
  );
}
.report-chart-label {
  font-size: 0.7rem;
  color: #7a7a7a;
  text-transform: uppercase;
}
.report-chart-month.is-before .report-chart-area {
  background: repeating-linear-gradient(
    -45deg,
    transparent 0 4px,
    #f5f5f5 4px 8px
  );
}
.report-chart-month.is-before .report-chart-label,
.report-chart-month.is-future .report-chart-label {
  color: #dbdbdb;
}
.report-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  margin-top: 0.5rem;
}
.report-swatch {
  display: inline-block;
  width: 0.8rem;
  height: 0.8rem;
  border-radius: 2px;
  margin-right: 0.3rem;
  vertical-align: -0.1rem;
}
.report-swatch.is-events {
  background: #ededed;
}
.report-swatch.is-came {
  background: hsl(171, 100%, 41%);
}
.report-swatch.is-assumed {
  background: repeating-linear-gradient(
    45deg,
    hsl(171, 100%, 41%) 0 2px,
    hsla(171, 100%, 41%, 0.25) 2px 4px
  );
}
</style>
