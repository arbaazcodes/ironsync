import Link from "next/link";
import { DeleteAccountForm } from "@/components/consumer/DeleteAccountForm";

export const metadata = { title: "Delete your account", description: "Delete your IronSync account and linked training records, or learn what data is retained." };

export default function DeleteAccountPage() {
  return <article className="mx-auto w-full max-w-2xl space-y-7 px-5 py-16 sm:py-24">
    <Link href="/" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Back to IronSync</Link>
    <header><p className="eyebrow">Your account. Your choice.</p><h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Delete your IronSync account.</h1><p className="mt-4 text-sm leading-relaxed text-primary-muted">Deleting your account removes your sign-in, profile, saved training and meal plans, workouts, calendar choices, check-ins, reminder settings and export records from the active service.</p></header>
    <DeleteAccountForm />
    <section className="space-y-3 text-sm leading-relaxed text-primary-muted"><h2 className="text-lg font-semibold text-primary">What remains</h2><p>Files you downloaded and local copies on other devices are not remotely erased. Clear IronSync’s site or app data on those devices. Hosting and database providers may retain operational logs and backups under their own retention policies; short-lived abuse-prevention counters may also remain.</p><p>Separate gym-membership records maintained by a gym are not linked to deletion of your public app account. Contact that gym for its records. Messages already processed by Google’s Gemini API are subject to Google’s applicable data practices.</p><p>If you cannot sign in or need help with a data request, contact <a href="mailto:support@ironsync.online" className="break-all underline">support@ironsync.online</a>. Read our <Link href="/privacy" className="underline">privacy policy</Link> for more details.</p></section>
  </article>;
}
