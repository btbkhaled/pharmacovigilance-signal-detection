import drugsJson from "@/data/drugs.json";
import eventsJson from "@/data/events.json";
import manifestJson from "@/data/manifest.json";
import methodsJson from "@/data/methods.json";
import nlpJson from "@/data/nlp.json";
import overviewJson from "@/data/overview.json";
import signalsJson from "@/data/signals.json";
import temporalJson from "@/data/temporal.json";
import type {
  DrugProfile,
  EventsPayload,
  Manifest,
  Methods,
  NlpPayload,
  Overview,
  SignalsPayload,
  TemporalPayload,
} from "./types";

export const overview = overviewJson as unknown as Overview;
export const signals = signalsJson as unknown as SignalsPayload;
export const drugs = (drugsJson as unknown as { profiles: DrugProfile[] }).profiles;
export const events = eventsJson as unknown as EventsPayload;
export const temporal = temporalJson as unknown as TemporalPayload;
export const nlp = nlpJson as unknown as NlpPayload;
export const methods = methodsJson as unknown as Methods;
export const manifest = manifestJson as unknown as Manifest;
