// "My direction plan": the "Not sure yet?" page as a one-to-two page PDF (docs/EXPLORE_DESIGN.md), in the roadmap's
// style (src/app/pdf/RoadmapPdf.tsx): bone paper, charcoal words, Barlow headings, Quantico text, Plex Mono facts, a
// sage-green "Start here", and boxes to tick with a pen. Real text, never a screenshot; links stay clickable.
import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { PALETTE } from "../palette.ts";
import { Masthead } from "../pdf/RoadmapPdf.tsx";
import { shortUrl } from "../resources/format.ts";
import { hasRutgers, NOT_RUTGERS, sitesIn, stages, stepLinks, steps, stepText, stepTitle, type StageId } from "./model.ts";

const C = { ...PALETTE, ink: "#34302C" };
const s = StyleSheet.create({
  page: { fontFamily: "Quantico", fontSize: 9, color: C.ink, backgroundColor: C.sage, paddingTop: 30, paddingBottom: 46, paddingHorizontal: 40 },
  fact: { fontFamily: "PlexMono", fontSize: 7.5 },
  title: { fontFamily: "Barlow", fontWeight: 700, fontSize: 24, color: C.blue, textAlign: "center", marginTop: 4 },
  h2: { fontFamily: "Barlow", fontWeight: 700, fontSize: 13.5, color: C.blue },
  h3: { fontFamily: "Barlow", fontWeight: 700, fontSize: 11.5, color: C.blue },
  body: { fontSize: 8.75, lineHeight: 1.35 },
  link: { color: C.violet, textDecoration: "none" },
  box: { width: 9, height: 9, borderWidth: 1, borderColor: C.blue, backgroundColor: C.sage, marginTop: 1.5 },
  footer: { position: "absolute", bottom: 18, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", paddingTop: 5,
    borderTopWidth: 1.5, borderTopStyle: "dotted", borderTopColor: C.sand, fontFamily: "PlexMono", fontSize: 7 },
  rule: { borderTopWidth: 1.5, borderTopColor: C.blue, marginTop: 12, paddingTop: 8 },
  line: { borderBottomWidth: 0.75, borderBottomColor: C.blue, height: 17 },
});

export function ExplorePdf({ stage, date, version }: { stage: StageId | null; date: string; version: string }) {
  const picked = stages.find((x) => x.id === stage);
  const quizzes = sitesIn("quiz"), workday = sitesIn("workday").filter((x) => !stage || x.stages.includes(stage));
  return (
    <Document title="My direction plan" author="Conflu" subject="A six-step plan to pick a career direction">
      <Page size="LETTER" style={s.page}>
        <Masthead />
        <Text style={s.title}>My direction plan</Text>
        <Text style={[s.fact, { textAlign: "center", marginTop: 3 }]}>
          {picked ? `${picked.label.toLowerCase()} · ${picked.pace}, ${picked.total}` : "about six weeks, about 2 hours a week"}
        </Text>

        {/* Start here, on the sage-green "look here first" fill. */}
        <View style={{ marginTop: 10, backgroundColor: C.sand, borderLeftWidth: 3, borderLeftColor: C.ochre, padding: 8 }}>
          <Text style={s.h3}>Start here</Text>
          <Text style={[s.body, { marginTop: 2 }]}>{picked ? picked.start : "Take one of the three career quizzes below. A direction is where you look next, and you can change it."}</Text>
        </View>

        {steps.map((st, i) => {
          const links = stepLinks(st, stage);
          return (
            <View key={st.id} style={{ marginTop: 9, paddingTop: 6, borderTopWidth: 1.5, borderTopStyle: "dotted", borderTopColor: C.sand }}>
              <View style={{ flexDirection: "row", gap: 7 }} wrap={false}>
                <View style={s.box} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Text style={s.h3}>{i + 1}. {stepTitle(st, stage)}</Text>
                    <Text style={s.fact}>{st.time}</Text>
                  </View>
                  <Text style={[s.body, { marginTop: 2 }]}>{stepText(st, stage)}</Text>
                </View>
              </View>
              <View style={{ marginLeft: 16 }}>
                {links.map((l) => (
                  <Text key={l.key} style={[s.body, { marginTop: 1.5 }]}>
                    <Link src={l.url} style={s.link}>{l.name}</Link>
                    <Text style={s.fact}>  {shortUrl(l.url)}{l.where ? ` · ${l.where}` : ""}</Text>
                  </Text>
                ))}
                {stage !== "hs" && hasRutgers(st, stage) && <Text style={[s.fact, { marginTop: 2 }]}>{NOT_RUTGERS}</Text>}
                {links.filter((l) => l.note).map((l) => <Text key={`${l.key}-note`} style={[s.body, { marginTop: 2 }]}>{l.note}</Text>)}
                <Text style={[s.body, { marginTop: 2 }]}><Text style={{ fontFamily: "Barlow", fontWeight: 700 }}>Done when: </Text>{st.doneWhen}</Text>
              </View>
            </View>
          );
        })}

        {/* The shortlist, to fill in by hand. */}
        <View style={s.rule} wrap={false}>
          <Text style={s.h2}>My shortlist</Text>
          <Text style={[s.fact, { marginTop: 2 }]}>career · why it caught my eye · gave me energy / drained me</Text>
          {[1, 2, 3, 4, 5].map((n) => (
            <View key={n} style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
              <Text style={[s.fact, { width: 8 }]}>{n}</Text>
              <View style={[s.line, { flex: 3 }]} /><View style={[s.line, { flex: 4 }]} /><View style={[s.line, { flex: 2 }]} />
            </View>
          ))}
          <Text style={[s.h3, { marginTop: 12 }]}>For now, I'm heading toward</Text>
          <View style={{ flexDirection: "row", gap: 6, alignItems: "flex-end" }}>
            <View style={[s.line, { flex: 1 }]} /><Text style={s.body}>because</Text><View style={[s.line, { flex: 1.4 }]} />
          </View>
        </View>

        <View style={s.rule} wrap={false}>
          <Text style={s.h2}>The quizzes and where to see the work</Text>
          {[...quizzes, ...workday].map((x) => (
            <View key={x.id} style={{ marginTop: 3 }}>
              <Text style={s.body}><Link src={x.url} style={s.link}>{x.name}</Link>: {x.focus}</Text>
              <Text style={s.fact}>{shortUrl(x.url)}</Text>
            </View>
          ))}
        </View>

        <View style={s.footer} fixed>
          <Text>conflu · my direction plan · {date}</Text>
          <Text render={({ pageNumber, totalPages }) => `data ${version} · page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
