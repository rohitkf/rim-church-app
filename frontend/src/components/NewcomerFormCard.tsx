import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useConfirmAction } from './ConfirmAction'
import { PutRight, Reason, Refused } from './PutRight'
import { SwitchLine } from './SettingRows'
import { ActionButton, Field, SectionTile, inputClasses } from './Surface'
import { NEWCOMER_FORM_KEY, choicesFromText, heardChoices, heardLabel, saveFormSettings, setFormLink, type FormSettings } from '../lib/newcomers'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePutRight, type Fault } from '../lib/usePutRight'

/**
 * What the newcomers' form says, for whoever keeps the list (0460): the
 * welcome words (the Owner: "custom text. We can update in settings what
 * the animation text should say"), the consent wording, the ways of
 * hearing about the church, whether it asks for a prayer request, and the
 * QR code that lets somebody fill it in on their own phone.
 *
 * Shut to begin with: it is looked at once, and the page is for the button
 * above it. `key` it by what was read, so what is typed starts from what is kept.
 */
export function NewcomerFormCard({ settings }: { settings: FormSettings }) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [welcome, setWelcome] = useState(settings.welcome_text)
  const [consent, setConsent] = useState(settings.consent_text)
  const [heard, setHeard] = useState(settings.heard_from.join('\n'))
  const [prayer, setPrayer] = useState(settings.asks_prayer)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)

  const choices = choicesFromText(heard)
  const faults: Fault<'welcome' | 'consent' | 'heard'>[] = []
  if (!welcome.trim()) faults.push({ spot: 'welcome', text: 'Give the welcome words.' })
  if (!consent.trim()) faults.push({ spot: 'consent', text: 'Give the consent wording.' })
  if (choices.length > 12) faults.push({ spot: 'heard', text: 'Twelve choices at most.' })
  const form = usePutRight(faults)
  const changed =
    welcome.trim() !== settings.welcome_text || consent.trim() !== settings.consent_text || prayer !== settings.asks_prayer || choices.join('\n') !== settings.heard_from.join('\n')

  const run = async (work: () => Promise<unknown>, done: string, failed: string) => {
    setBusy(true)
    setRefused(null)
    try {
      await work()
      await queryClient.invalidateQueries({ queryKey: NEWCOMER_FORM_KEY })
      showToast(done)
    } catch (err) {
      setRefused(errorText(err, failed))
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!form.check()) return
    void run(() => saveFormSettings({ welcome_text: welcome, consent_text: consent, heard_from: choices, asks_prayer: prayer }), 'Saved. The form says this from now on.', 'That was not saved. Try again.')
  }

  return (
    <SectionTile title="What the form says" hint="The welcome words, the consent wording, and the QR code for people’s own phones" collapsible defaultOpen={false}>
      <div className="flex flex-col gap-5">
        <div ref={form.at('welcome')} className="flex flex-col gap-2">
          <Field required label="Welcome words" hint="Shown over the whole screen once somebody has registered.">
            <input value={welcome} maxLength={80} onChange={(e) => setWelcome(e.target.value)} className={`${inputClasses} ${form.of('welcome') ? 'field-error' : ''}`} {...form.marked('welcome')} />
          </Field>
          <Reason id={form.reasonId('welcome')} text={form.of('welcome')} />
        </div>
        <div ref={form.at('consent')} className="flex flex-col gap-2">
          <Field required label="Consent wording, beside the tick" hint="Somebody who has registered keeps the wording they were shown.">
            <textarea value={consent} maxLength={2000} rows={6} onChange={(e) => setConsent(e.target.value)} className={`${inputClasses} min-h-36 py-2.5 ${form.of('consent') ? 'field-error' : ''}`} {...form.marked('consent')} />
          </Field>
          <Reason id={form.reasonId('consent')} text={form.of('consent')} />
        </div>
        <div ref={form.at('heard')} className="flex flex-col gap-2">
          <Field label="How did you hear about us: your own choices" hint="One on each line. “A friend” and “Other” are always on the form after these, and need not be typed: each asks a question of its own.">
            <textarea value={heard} rows={4} onChange={(e) => setHeard(e.target.value)} className={`${inputClasses} min-h-28 py-2.5 ${form.of('heard') ? 'field-error' : ''}`} {...form.marked('heard')} />
          </Field>
          <Reason id={form.reasonId('heard')} text={form.of('heard')} />
          {/* The whole list as somebody filling in the form meets it: the two that are always there were taken for missing. */}
          <p className="text-body-sm text-on-surface-variant" data-testid="heard-offered">
            The form offers, in this order: <span className="text-on-surface [overflow-wrap:anywhere]">{heardChoices(choices).map(heardLabel).join(', ')}</span>.
          </p>
        </div>
        <SwitchLine label="Ask for a prayer request" hint="A box on the form. Whoever can see the newcomers list reads what is written in it." checked={prayer} onChange={setPrayer} />
        <PutRight title="Before this is saved:" faults={form.faults} onGo={form.goTo} />
        <div>
          <ActionButton disabled={busy || !changed} onClick={save}>
            {busy ? 'Saving…' : changed ? 'Save' : 'Saved'}
          </ActionButton>
        </div>

        <div className="flex flex-col gap-3 border-t border-outline-variant pt-5">
          <SwitchLine
            label="QR code for people’s own phones"
            hint={
              settings.link
                ? 'On. Anybody who scans the code on the Newcomers page can fill in the form, with no account.'
                : 'Off. The form opens only from Start registration, on the phone of somebody who may register newcomers.'
            }
            checked={!!settings.link}
            onChange={(on) => {
              if (busy) return
              if (on) void run(() => setFormLink(true), 'The QR code is on', 'It was not turned on. Try again.')
              else
                ask({
                  title: 'Turn the QR code off?',
                  body: 'A code that has been printed or saved stops working at once. Turning it on again makes a new one.',
                  confirmLabel: 'Turn it off',
                  onConfirm: () => void run(() => setFormLink(false), 'The QR code is off', 'It was not turned off. Try again.'),
                })
            }}
          />
          {settings.link && (
            <div>
              <ActionButton
                tone="quiet"
                size="sm"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: 'Make a new QR code?',
                    body: 'The old code stops working at once, wherever it has been printed or saved. Use this if the code has got to somebody it should not have.',
                    confirmLabel: 'Make a new code',
                    onConfirm: () => void run(() => setFormLink(true), 'A new QR code was made', 'A new code was not made. Try again.'),
                  })
                }
              >
                Make a new code
              </ActionButton>
            </div>
          )}
        </div>
        <Refused text={refused} />
      </div>
      {dialog}
    </SectionTile>
  )
}
