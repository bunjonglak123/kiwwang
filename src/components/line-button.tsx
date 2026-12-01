// A plain <a> on purpose: the OAuth redirect must be a full navigation.
// Before launch, swap in LINE's official login button image from the LINE Login design guidelines.
export function LineButton({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="flex h-12 w-full items-center justify-center rounded-xl bg-[#06C755] font-medium text-white transition hover:bg-[#05b34c]"
    >
      {label}
    </a>
  );
}
