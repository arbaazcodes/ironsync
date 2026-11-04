/** Original, lightweight vector artwork. No third-party tracking or image downloads. */
export function SetupArtwork({ variant = "train", className = "" }: { variant?: "train" | "food" | "body"; className?: string }) {
  return <svg viewBox="0 0 480 300" fill="none" className={className} aria-hidden="true">
    <rect x="24" y="20" width="432" height="260" rx="42" fill="currentColor" opacity=".035" />
    <circle cx="255" cy="147" r="106" fill="#d91f35" opacity=".09" />
    <circle cx="255" cy="147" r="85" stroke="#d91f35" strokeOpacity=".2" strokeDasharray="4 9" />
    <path d="M56 254H425" stroke="currentColor" strokeOpacity=".15" strokeWidth="2" />
    {variant === "food" ? <>
      <circle cx="248" cy="151" r="85" fill="white" stroke="#18181b" strokeWidth="5" />
      <circle cx="248" cy="151" r="65" stroke="#e4e4e7" strokeWidth="2" />
      <path d="M199 129c-15-26 14-37 25-22 10-30 39-13 24 7 30-7 35 25 9 27-7 23-29 16-31 0-19 14-37 1-27-12Z" fill="#64836c" />
      <path d="M270 150c27-18 49 9 31 35-21 29-51 0-31-35Z" fill="#d91f35" />
      <path d="M207 173c9-15 31-15 40 0l-4 21h-33Z" fill="#edbf69" />
      <path d="M137 91v42m-10-42v30q10 18 20 0V91m-10 42v85M360 91v127m0-127c-19 19-19 52 0 52" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </> : <>
      <path d="m247 176-33 45-10 33h-29l17-46 23-46m55 6 30 47 30 27-17 18-41-34-33-46" stroke="#18181b" strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m228 94-17 64c8 25 44 36 67 8l-14-70Z" fill="#d91f35" />
      <circle cx="249" cy="64" r="24" fill="#d5a28d" />
      <path d="M225 59c-1-32 46-35 48 0l-15-10-33 10Z" fill="#18181b" />
      <path d="m222 105-31 36-38-12m111-22 29 35 36-20" stroke="#d5a28d" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m142 118 19 10m163-11 20-8" stroke="#18181b" strokeWidth="9" strokeLinecap="round" />
      <path d="m137 110-7 21m35-15-7 21m164-30 8 21m11-28 8 21" stroke="#18181b" strokeWidth="12" strokeLinecap="round" />
      {variant === "body" && <path d="M380 73v152m-8-152h16m-16 152h16m-8-123h10m-10 30h10m-10 30h10m-10 30h10" stroke="#d91f35" strokeWidth="3" />}
    </>}
    <rect x="42" y="54" width="94" height="55" rx="16" fill="#18181b" />
    <path d="m59 85 12-13 12 8 14-14 12 7" stroke="#ff6376" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="391" cy="220" r="27" fill="#d91f35" />
    <path d="m380 220 8 8 15-17" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
