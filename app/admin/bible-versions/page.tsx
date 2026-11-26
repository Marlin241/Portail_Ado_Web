"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Switch } from "@/components/ui/switch"
import { Spinner } from "@/components/ui/spinner"
import { adminListVersionsBible, adminSetVisibiliteVersionBible } from "@/lib/api/biblique"
import type { ApiError, TraductionBibliqueAdmin } from "@/lib/api/types"

const NOMS_LANGUES: Record<string, string> = {
  fr: "Français",
  en: "Anglais",
  kg: "Kituba",
  wo: "Wolof",
}

function nomLangue(code: string): string {
  return NOMS_LANGUES[code] ?? code.toUpperCase()
}

function formatNombre(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n)
}

function LigneVersion({
  version,
  enCours,
  onChange,
}: {
  version: TraductionBibliqueAdmin
  enCours: boolean
  onChange: (active: boolean) => void
}) {
  const idInterrupteur = `version-${version.code}`
  return (
    <li className="border-border flex items-start gap-4 border-b py-4 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label htmlFor={idInterrupteur} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-kairos-display text-[16px] font-bold">{version.nom}</span>
          <span className="text-muted-foreground text-[13px] font-semibold">{version.code}</span>
        </label>
        <span className="text-muted-foreground text-[13px]">
          {formatNombre(version.nb_versets)} versets
        </span>
        {version.droits ? (
          <span className="text-muted-foreground line-clamp-2 text-[12px] leading-snug" title={version.droits}>
            {version.droits}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-0.5">
        {enCours ? <Spinner className="size-4" /> : null}
        <span className="text-muted-foreground hidden text-[13px] sm:inline" aria-hidden="true">
          {version.active ? "Visible" : "Masquée"}
        </span>
        <Switch
          id={idInterrupteur}
          checked={version.active}
          disabled={enCours}
          onCheckedChange={onChange}
          aria-label={`${version.nom} visible chez les ados`}
        />
      </div>
    </li>
  )
}

export default function AdminVersionsBiblePage() {
  const { data, error, isLoading, mutate } = useSWR("admin-versions-bible", adminListVersionsBible)
  const [enCours, setEnCours] = useState<string | null>(null)

  const groupes = useMemo(() => {
    const parLangue = new Map<string, TraductionBibliqueAdmin[]>()
    for (const version of data ?? []) {
      const liste = parLangue.get(version.langue) ?? []
      liste.push(version)
      parLangue.set(version.langue, liste)
    }
    return [...parLangue.entries()]
  }, [data])

  const nbVisibles = (data ?? []).filter((v) => v.active).length

  async function changerVisibilite(version: TraductionBibliqueAdmin, active: boolean) {
    setEnCours(version.code)
    try {
      const misAJour = await adminSetVisibiliteVersionBible(version.code, active)
      await mutate(
        (courant) => courant?.map((v) => (v.code === misAJour.code ? misAJour : v)),
        { revalidate: false },
      )
      toast.success(active ? `${version.nom} est visible chez les ados.` : `${version.nom} est masquée.`)
    } catch (err) {
      toast.error((err as ApiError).message ?? "La modification n'a pas pu être enregistrée.")
    } finally {
      setEnCours(null)
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      <AdminPageHeader
        eyebrow="Contenus de l'app"
        title="Versions de la Bible"
        description="Choisis les versions que les ados peuvent lire et télécharger. Une version masquée disparaît de l'app ; les notes et surlignages des ados sont conservés."
      />

      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-8 px-5 md:px-10">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spinner className="size-6" />
          </div>
        ) : error ? (
          <p className="text-destructive text-[15px]">
            Impossible de charger les versions : {(error as ApiError).message ?? "erreur inconnue"}.
          </p>
        ) : groupes.length === 0 ? (
          <p className="text-muted-foreground text-[15px]">Aucune version de la Bible n'est encore en base.</p>
        ) : (
          <>
            <p className="text-muted-foreground text-[14px]">
              {nbVisibles} version{nbVisibles > 1 ? "s" : ""} visible{nbVisibles > 1 ? "s" : ""} sur {data?.length}.
            </p>
            {groupes.map(([langue, versions]) => (
              <section key={langue} className="flex flex-col gap-1">
                <h2 className="text-muted-foreground text-xs font-semibold uppercase tracking-[0.08em]">
                  {nomLangue(langue)}
                </h2>
                <ul>
                  {versions.map((version) => (
                    <LigneVersion
                      key={version.code}
                      version={version}
                      enCours={enCours === version.code}
                      onChange={(active) => changerVisibilite(version, active)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}

        <p className="text-muted-foreground border-border border-t pt-4 text-[13px] leading-relaxed">
          Pour ajouter une version, dépose son fichier XML dans le dossier <code>Bible/</code> du backend et
          publie-le : elle est importée au prochain déploiement, puis apparaît ici.
        </p>
      </div>
    </div>
  )
}
