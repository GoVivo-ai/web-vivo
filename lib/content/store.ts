import "server-only";
import { SEED } from "./seed";
import type { SiteContent, PageDoc } from "@/lib/blocks/types";
import { hasSupabase } from "@/lib/supabase/config";
import { supabaseAdmin } from "@/lib/supabase/server";

const SINGLETON_ID = "main";

/**
 * Pages added to the seed after the site was first saved don't exist in the
 * stored doc. Append any seed page whose path the stored doc doesn't have, so
 * new pages ship with a deploy without overwriting edited content.
 */
function withNewSeedPages(doc: SiteContent): SiteContent {
  const have = new Set(doc.pages.map((p) => p.path));
  const missing = SEED.pages.filter((p) => !have.has(p.path));
  return missing.length ? { ...doc, pages: [...doc.pages, ...missing] } : doc;
}

const MEDIA_KEYS = ["image", "imageAlt", "flip", "center", "calendlyUrl"] as const;
const ITEM_LISTS = ["steps", "cards", "people", "items"] as const;

function fillMissing(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const k of MEDIA_KEYS) {
    const v = source[k];
    if (v !== undefined && v !== "" && (target[k] === undefined || target[k] === "")) target[k] = v;
  }
}

/**
 * Photos and media flags added to the seed after the site was first saved are
 * missing from the stored doc (the editor saved the whole document without
 * them). Fill those gaps from the seed — block by block (matched by id) and,
 * inside repeatable lists, item by item (matched by index) — without ever
 * overriding a value an editor has set. Footer phone / email work the same way.
 */
function withSeedMedia(doc: SiteContent): SiteContent {
  const seedBlocks = new Map(SEED.pages.flatMap((p) => p.blocks.map((b) => [b.id, b] as const)));
  for (const page of doc.pages) {
    for (const block of page.blocks) {
      const seed = seedBlocks.get(block.id);
      if (!seed || seed.type !== block.type) continue;
      const props = block.props as Record<string, unknown>;
      const sprops = seed.props as Record<string, unknown>;
      fillMissing(props, sprops);
      for (const list of ITEM_LISTS) {
        const a = props[list], b = sprops[list];
        if (!Array.isArray(a) || !Array.isArray(b)) continue;
        a.forEach((item, i) => {
          if (!item || typeof item !== "object") return;
          // Items that carry a name (people) are matched to the seed by name, so
          // removing or reordering someone never hands another person's photo/copy.
          const name = (item as Record<string, unknown>).name;
          const byName = typeof name === "string" && name.trim()
            ? b.find((s) => s && typeof s === "object" && (s as Record<string, unknown>).name === name)
            : undefined;
          const match = byName ?? b[i];
          if (match && typeof match === "object") fillMissing(item as Record<string, unknown>, match as Record<string, unknown>);
        });
      }
    }
  }
  // Buttons still pointing at "#" take the seed's real href (e.g. Company LinkedIn).
  for (const page of doc.pages) for (const block of page.blocks) {
    const seed = seedBlocks.get(block.id); if (!seed) continue;
    for (const k of ["primaryCta", "secondaryCta", "cta"]) {
      const cta = (block.props as Record<string, any>)[k], scta = (seed.props as Record<string, any>)[k];
      if (cta && (!cta.href || cta.href === "#") && scta?.href && scta.href !== "#") cta.href = scta.href;
    }
  }
  const f = doc.settings?.footer as Record<string, unknown> | undefined;
  if (f) {
    if (!f.phone || f.phone === "(385) 342-5646") f.phone = SEED.settings.footer.phone;
    if (!f.email) f.email = SEED.settings.footer.email;
    if (typeof f.contactLine === "string" && /\[ add/.test(f.contactLine)) f.contactLine = SEED.settings.footer.contactLine;
  }
  return doc;
}

/**
 * The entire site content is stored as one JSON document in the `site_content`
 * table (id = 'main'). This keeps the editor simple and atomic. Falls back to
 * the seed when Supabase isn't configured or the row doesn't exist yet.
 */
/**
 * Webhook settings used to be stored in this document, which public pages
 * receive. They now live in integration_settings; never let them back through.
 */
function withoutIntegrations(doc: SiteContent): SiteContent {
  if (!doc.settings || !("integrations" in doc.settings)) return doc;
  const { integrations: _dropped, ...settings } = doc.settings as SiteContent["settings"] & { integrations?: unknown };
  return { ...doc, settings };
}

// People removed from the public site. Their entries may still exist in the
// stored content (admin only); they must never reach a public page, not even
// in the serialized props.
const HIDDEN_PEOPLE = /daniel\s+hern[aá]ndez/i;

function withoutHiddenPeople(page: PageDoc): PageDoc {
  const blocks = (page.blocks ?? []).map((b) => {
    const props = b.props as { people?: Array<{ name?: string; image?: string }> } | undefined;
    if (b.type !== "founders" || !Array.isArray(props?.people)) return b;
    const people = props.people.filter(
      (m) => !HIDDEN_PEOPLE.test(String(m?.name ?? "")) && !/daniel-hernandez/i.test(String(m?.image ?? "")),
    );
    return { ...b, props: { ...props, people } } as typeof b;
  });
  return { ...page, blocks };
}

export async function getSiteContent(): Promise<SiteContent> {
  if (!hasSupabase) return SEED;
  try {
    const sb = supabaseAdmin();
    const { data, error } = await sb.from("site_content").select("doc").eq("id", SINGLETON_ID).maybeSingle();
    if (error || !data?.doc) return SEED;
    const doc = withoutIntegrations(withSeedMedia(withNewSeedPages(data.doc as SiteContent)));
    return { ...doc, pages: doc.pages.map(withoutHiddenPeople) };
  } catch {
    return SEED;
  }
}

export async function saveSiteContent(doc: SiteContent): Promise<{ ok: boolean; error?: string }> {
  if (!hasSupabase) return { ok: false, error: "Supabase not configured" };
  try {
    const sb = supabaseAdmin();
    const { error } = await sb
      .from("site_content")
      .upsert({ id: SINGLETON_ID, doc: withoutIntegrations(doc), updated_at: new Date().toISOString() });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function getPage(path: string): Promise<PageDoc | undefined> {
  const content = await getSiteContent();
  return content.pages.find((p) => p.path === path);
}

export async function getAllPaths(): Promise<string[]> {
  const content = await getSiteContent();
  return content.pages.map((p) => p.path);
}
