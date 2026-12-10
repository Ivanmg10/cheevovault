import Link from 'next/link'
import Image from 'next/image'

/**
 * One rare unlock on the shelf: its badge, how rare it is (in its platform's own measure, `stat` with its `unit`),
 * its name over two lines at most and its game. The whole tile opens the achievement on its game's page.
 */
export default function MainPageRarestTile({ href, imageUrl, title, subtitle, stat, unit }: { href: string; imageUrl?: string; title: string; subtitle: string; stat: string; unit: string }) {
  return (
    <li className="min-w-0">
      <Link href={href} className="group flex h-full flex-col gap-1.5 rounded-box bg-bg-main p-2.5 hover:bg-bg-tertiary transition-colors focus-ring">
        {imageUrl ? (
          <Image src={imageUrl} alt="" width={56} height={56} unoptimized className="size-14 rounded-icon object-cover bg-ink/10" />
        ) : (
          <span aria-hidden="true" className="size-14 rounded-icon bg-ink/10" />
        )}
        <span className="flex items-baseline gap-1">
          <span className="font-display italic font-extrabold text-[22px] leading-none tabular-nums text-hardcore">{stat}</span>
          <span className="text-[10px] text-text-secondary">{unit}</span>
        </span>
        <span className="line-clamp-2 text-xs font-semibold leading-tight text-text-main group-hover:underline">{title}</span>
        <span className="truncate text-[10px] text-text-secondary">{subtitle}</span>
      </Link>
    </li>
  )
}
