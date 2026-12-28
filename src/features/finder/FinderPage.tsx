import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  findScents,
  type Audience,
  type Character,
  type Climate,
  type FinderAnswers,
  type Loudness,
} from '@/domain/finder';
import { NOTES } from '@/data/notes';
import { PERFUMES } from '@/data/perfumes';
import { useDiscovery } from '@/store/discoveryStore';
import { Blotter } from '@/shared/ui/Blotter';
import { BottleVisual, Flacon } from '@/shared/ui/BottleVisual';
import { Footer } from '@/shared/ui/Footer';
import { Icon } from '@/shared/ui/Icon';
import { ease } from '@/shared/motion/motion';

type Draft = Partial<FinderAnswers>;

interface StepOption {
  value: string;
  label: string;
  desc: string;
}
interface Step {
  key: keyof FinderAnswers;
  title: string;
  options: StepOption[];
}

const STEPS: Step[] = [
  {
    key: 'audience',
    title: 'Who is it for?',
    options: [
      { value: 'him', label: 'For him', desc: 'Masculine and unisex bottles' },
      { value: 'her', label: 'For her', desc: 'Feminine and unisex bottles' },
      { value: 'any', label: 'Anyone', desc: 'Every perfume in the library' },
    ],
  },
  {
    key: 'climate',
    title: 'When will it be worn?',
    options: [
      { value: 'warm', label: 'Warm days', desc: 'Spring and summer' },
      { value: 'cold', label: 'Cold evenings', desc: 'Autumn and winter' },
      { value: 'any', label: 'All year', desc: 'One scent for every season' },
    ],
  },
  {
    key: 'character',
    title: 'What should it feel like?',
    options: [
      { value: 'fresh', label: 'Fresh and clean', desc: 'Citrus, sea air, crisp herbs' },
      { value: 'warm-sweet', label: 'Warm and sweet', desc: 'Amber, vanilla, tonka' },
      { value: 'dark-bold', label: 'Dark and bold', desc: 'Woods, leather, spice' },
      { value: 'floral', label: 'Romantic and floral', desc: 'Rose, jasmine, white petals' },
    ],
  },
  {
    key: 'loudness',
    title: 'How far should it carry?',
    options: [
      { value: 'soft', label: 'Close to the skin', desc: 'Only someone beside you notices' },
      { value: 'balanced', label: 'Arm’s length', desc: 'Noticed in conversation' },
      { value: 'loud', label: 'Across the room', desc: 'It arrives before you do' },
    ],
  },
  {
    key: 'lovedNoteId',
    title: 'Is there a note you already love?',
    options: [
      ...[
        'vanilla', 'rose', 'oud', 'bergamot',
        'tobacco', 'iris', 'coconut', 'coffee',
        'sandalwood', 'vetiver', 'leather', 'amber',
      ].map(
        (id) => ({
          value: id,
          label: NOTES[id]?.name ?? id,
          desc: NOTES[id]?.description ?? '',
        }),
      ),
      { value: '', label: 'No, surprise me', desc: '' },
    ],
  },
];

/** The bottle beside the questions takes on the character being chosen. */
const STAGE = { fresh: 'fresh', 'warm-sweet': 'amber', 'dark-bold': 'leather', floral: 'floral' } as const;

export function FinderPage() {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  const navigate = useNavigate();
  const setComparisonOriginal = useDiscovery((s) => s.setComparisonOriginal);
  const setComparisonClone = useDiscovery((s) => s.setComparisonClone);

  const done = step >= STEPS.length;
  const picks = useMemo(() => {
    if (!done) return [];
    const answers: FinderAnswers = {
      audience: (draft.audience ?? 'any') as Audience,
      climate: (draft.climate ?? 'any') as Climate,
      character: (draft.character ?? 'warm-sweet') as Character,
      loudness: (draft.loudness ?? 'balanced') as Loudness,
      lovedNoteId: draft.lovedNoteId || null,
    };
    return findScents(answers, PERFUMES, NOTES);
  }, [done, draft]);

  const choose = (key: keyof FinderAnswers, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setStep((s) => s + 1);
  };

  const retake = () => {
    setDraft({});
    setStep(0);
  };

  const compareTopTwo = () => {
    if (picks.length < 2) return;
    setComparisonOriginal(picks[0].perfume.id);
    setComparisonClone(picks[1].perfume.id);
    navigate('/discover', { state: { scrollTo: 'compare' } });
  };

  const current = STEPS[step];
  const stage = draft.character ? STAGE[draft.character] : 'sweet';

  // the answers so far, written on the label
  const answered = STEPS.slice(0, step)
    .map((st) => st.options.find((o) => o.value === draft[st.key])?.label)
    .filter((l) => l !== undefined)
    .map((l, i) => (i ? l.toLowerCase() : l));

  if (done)
    return (
      <>
        <main className="shell pt-10 sm:pt-12">
          <h1 className="h-page">Three to try</h1>
          <p className="mt-3 text-[17px] text-ink-2">Ranked by how well they fit your answers</p>
          <ol className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-3">
            {picks.map(({ perfume, matchPct, reasons }) => (
              <li key={perfume.id}>
                <button type="button" onClick={() => navigate(`/s/${perfume.id}`)} className="group block w-full rounded-card text-left">
                  <span className="block aspect-[4/5] overflow-hidden rounded-card">
                    <BottleVisual perfume={perfume} sizes="(min-width: 768px) 420px, 100vw" />
                  </span>
                  <span className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="font-display text-[28px] leading-8 text-ink transition-colors group-hover:text-accent">
                      {perfume.name}
                    </span>
                    <span className="shrink-0 text-[15px] tabular-nums text-ink-2">{matchPct}% fit</span>
                  </span>
                  <span className="block text-[15px] text-ink-2">
                    {perfume.brand}
                    {perfume.year ? <span className="tabular-nums">, {perfume.year}</span> : null}
                  </span>
                </button>
                <ul className="mt-4 text-[15px] leading-6 text-ink-2">
                  {reasons.map((r) => (
                    <li key={r} className="border-t border-line py-2">
                      {r}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-2">
            {picks.length >= 2 && (
              <button type="button" onClick={compareTopTwo} className="btn btn-lg btn-primary">
                Compare my top two
              </button>
            )}
            <button type="button" onClick={retake} className="btn btn-lg btn-quiet">
              Start over
            </button>
          </div>
        </main>
        <Footer />
      </>
    );

  return (
    <main className="lg:grid lg:min-h-[calc(100vh-64px)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex flex-col px-5 pb-16 pt-8 sm:px-8 lg:justify-center lg:py-12 lg:pl-[max(32px,calc((100vw-1360px)/2+32px))] lg:pr-16">
        <div className="flex items-center gap-3 text-[14px] text-ink-2">
          <span className="tabular-nums">
            {step + 1} of {STEPS.length}
          </span>
          <span aria-hidden className="h-1 w-40 overflow-hidden rounded-[2px] bg-raised">
            <motion.span
              className="block h-full origin-left bg-ink"
              animate={{ scaleX: (step + 1) / STEPS.length }}
              initial={false}
              transition={{ duration: 0.3, ease: ease.enter }}
            />
          </span>
        </div>

        <motion.section
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: ease.enter }}
          aria-labelledby="question"
        >
          <h1 id="question" className="h-page mt-5 max-w-[20ch] text-balance">
            {current.title}
          </h1>
          <ul className={`mt-8 ${current.key === 'lovedNoteId' ? 'grid grid-cols-2 gap-x-6 sm:grid-cols-3' : 'max-w-[620px]'}`}>
            {current.options.map((opt) => (
              <li key={opt.value || 'surprise'} className="border-t border-line">
                <button
                  type="button"
                  onClick={() => choose(current.key, opt.value)}
                  title={current.key === 'lovedNoteId' ? opt.desc : undefined}
                  className={`group flex w-full items-center gap-4 text-left ${current.key === 'lovedNoteId' ? 'h-14' : 'h-[76px]'}`}
                >
                  {current.key === 'lovedNoteId' && opt.value && <Blotter noteId={opt.value} />}
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-ink transition-colors group-hover:text-accent ${
                        current.key === 'lovedNoteId' ? 'text-[16px]' : 'font-display text-[22px] leading-7'
                      }`}
                    >
                      {opt.label}
                    </span>
                    {current.key !== 'lovedNoteId' && opt.desc && (
                      <span className="block truncate text-[15px] leading-5 text-ink-2">{opt.desc}</span>
                    )}
                  </span>
                  {current.key !== 'lovedNoteId' && (
                    <Icon name="right" className="text-muted transition-colors group-hover:text-accent" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </motion.section>

        <div className="mt-6 h-10">
          {step > 0 && (
            <button type="button" onClick={() => setStep((n) => n - 1)} className="btn btn-text -ml-2">
              <Icon name="prev" />
              Back
            </button>
          )}
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-stage lg:block" aria-hidden>
        <motion.span
          key={stage}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <Flacon shape="edp" family={stage} label={answered.length ? answered.join(', ') : 'Your scent'} sizes="700px" />
        </motion.span>
      </div>
    </main>
  );
}
