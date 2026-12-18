import {
  PROMOTION_STATES,
  buildAffiliateContext,
  renderDealRadarCard,
  shouldShowAffiliateDisclosure
} from "./affiliate-core.mjs";
import { loadAffiliateData, loadDealRadar } from "./affiliate-data.mjs";
import "./affiliate-elements.mjs";

const SECTION_BY_STATE = Object.freeze({
  [PROMOTION_STATES.UPCOMING]: "upcoming-offers",
  [PROMOTION_STATES.EXPIRED]: "expired-offers",
  [PROMOTION_STATES.UNAVAILABLE]: "unavailable-offers",
  [PROMOTION_STATES.REVIEW_REQUIRED]: "review-offers"
});

function debugModeEnabled() {
  const developmentHosts = new Set([
    "localhost",
    "127.0.0.1",
    "[::1]"
  ]);
  if (!developmentHosts.has(window.location.hostname)) {
    return false;
  }

  const params = new URLSearchParams(window.location.search);
  return (
    document.documentElement.dataset.environment === "development" ||
    params.get("affiliateDebug") === "1"
  );
}

function appendOffer(container, context, debug) {
  const offer = document.createElement("affiliate-offer");
  offer.setAttribute("promotion-id", context.promotion.id);
  if (debug && context.state === PROMOTION_STATES.REVIEW_REQUIRED) {
    offer.setAttribute("debug", "");
  }
  container.append(offer);
}

async function renderDealsPage() {
  const pageStatus = document.querySelector("#deals-status");
  const emptyState = document.querySelector("#deals-empty");
  const disclosure = document.querySelector("#deals-disclosure");
  const debug = debugModeEnabled();

  try {
    const [data, dealRadar] = await Promise.all([
      loadAffiliateData(),
      loadDealRadar()
    ]);
    const contexts = data.promotions.map((promotion) =>
      buildAffiliateContext(promotion, data, new Date())
    );
    const visibleContexts = contexts.filter(
      ({ state }) =>
        state !== PROMOTION_STATES.REVIEW_REQUIRED || debug
    );

    // The Deal Radar is editorial. A promotion named in data/deal-radar.json
    // appears with its own title, sentence and picture; the rest of the active
    // promotions follow in placement order, as cards of the same shape.
    const editorialEntries = new Map(
      (dealRadar?.entries ?? []).map((entry, index) => [
        entry.promotionId,
        { entry, order: index }
      ])
    );
    const activeContexts = [];

    // The partner shelf is grouped by programme, one heading per partner, so the
    // cards can carry plain product names: the heading already says whose they are.
    // Groups appear in the order the data gives them, not in file order.
    const partnerGroups = document.querySelector("#partner-groups");
    const groupByProgramme = new Map();
    const ordered = [...visibleContexts].sort(
      (a, b) =>
        (a.promotion?.placementOrder ?? Number.MAX_SAFE_INTEGER) -
        (b.promotion?.placementOrder ?? Number.MAX_SAFE_INTEGER)
    );

    for (const context of ordered) {
      // A partner campaign is not a deal among deals. It sits at the top of the
      // page, above the deals it competes with, because that is what the partner
      // agreed to and what the reader came for if they follow the programme.
      // A promotion chosen for the Deal Radar is editorial, not a shelf card: it
      // moves down to the radar instead of appearing twice on the same page.
      const curated = editorialEntries.has(context.promotion.id);
      const inPartnerShelf =
        context.promotion?.placement === "partner-shelf" &&
        context.state === PROMOTION_STATES.ACTIVE &&
        !curated;

      if (inPartnerShelf) {
        const programmeId = context.program?.id ?? "unknown";
        let group = groupByProgramme.get(programmeId);
        if (!group) {
          const wrapper = document.createElement("div");
          wrapper.className = "partner-group";
          const heading = document.createElement("h3");
          heading.className = "partner-group-title";
          heading.textContent = context.program?.name ?? "Partner";
          const list = document.createElement("div");
          list.className = "offer-list";
          wrapper.append(heading, list);
          partnerGroups.append(wrapper);
          group = list;
          groupByProgramme.set(programmeId, group);
        }
        appendOffer(group, context, debug);
        continue;
      }

      // The Deal Radar is curated: it shows what the editor wrote about (launches,
      // good deals), not every live promotion. The rest of the active campaigns
      // live in the partner feature articles, with their full lists.
      if (context.state === PROMOTION_STATES.ACTIVE) {
        if (curated) {
          activeContexts.push(context);
        }
        continue;
      }

      const targetId = SECTION_BY_STATE[context.state];
      const container = document.querySelector(`#${targetId} .offer-list`);
      const section = document.querySelector(`#${targetId}`);
      if (!container || !section) {
        continue;
      }

      appendOffer(container, context, debug);
      section.hidden = false;
    }

    if (partnerGroups) {
      // An empty shelf is not a section. When the only partner-shelf promotion
      // moves into the Deal Radar, the heading goes with it.
      partnerGroups.closest("section").hidden = groupByProgramme.size === 0;
    }

    const radarSection = document.querySelector("#deal-radar");
    const radarContainer = document.querySelector("#deal-radar-entries");
    if (radarSection && radarContainer) {
      const ordered = [...activeContexts].sort((a, b) => {
        const aOrder =
          editorialEntries.get(a.promotion.id)?.order ?? Number.MAX_SAFE_INTEGER;
        const bOrder =
          editorialEntries.get(b.promotion.id)?.order ?? Number.MAX_SAFE_INTEGER;
        if (aOrder !== bOrder) {
          return aOrder - bOrder;
        }
        return (
          (a.promotion?.placementOrder ?? Number.MAX_SAFE_INTEGER) -
          (b.promotion?.placementOrder ?? Number.MAX_SAFE_INTEGER)
        );
      });

      for (const context of ordered) {
        const editorial =
          editorialEntries.get(context.promotion.id)?.entry ?? null;
        radarContainer.insertAdjacentHTML(
          "beforeend",
          renderDealRadarCard({ ...context, editorial })
        );
      }

      radarSection.hidden = radarContainer.children.length === 0;
    }

    if (shouldShowAffiliateDisclosure(visibleContexts)) {
      disclosure.replaceChildren(
        document.createElement("affiliate-disclosure")
      );
      disclosure.hidden = false;
    }

    emptyState.hidden = visibleContexts.length > 0;
    pageStatus.textContent =
      visibleContexts.length > 0
        ? `${visibleContexts.length} ${visibleContexts.length === 1 ? "deal" : "deals"} available to view.`
        : "No approved deals are published right now.";
  } catch (error) {
    console.error("ASP deals configuration error:", error);
    emptyState.hidden = false;
    emptyState.querySelector("h2").textContent =
      "Deals could not be loaded";
    emptyState.querySelector("p").textContent =
      "Try again later. No unsafe link was displayed.";
    pageStatus.textContent =
      "Error loading the Deals page.";
  }
}

renderDealsPage();
