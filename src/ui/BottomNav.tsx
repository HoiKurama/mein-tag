import { NavLink } from 'react-router'
import { IconHeute, IconMehr, IconPlaner, IconSchule, IconTraining } from './Icons'

const TABS = [
  { pfad: '/heute', text: 'Heute', Icon: IconHeute },
  { pfad: '/planer', text: 'Planer', Icon: IconPlaner },
  { pfad: '/schule', text: 'Schule', Icon: IconSchule },
  { pfad: '/training', text: 'Training', Icon: IconTraining },
  { pfad: '/mehr', text: 'Mehr', Icon: IconMehr },
]

export function BottomNav() {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-linie bg-grund/92 backdrop-blur-md"
    >
      <ul className="mx-auto flex max-w-[560px] px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1">
        {TABS.map(({ pfad, text, Icon }) => (
          <li key={pfad} className="flex-1">
            <NavLink
              to={pfad}
              className={({ isActive }) =>
                `flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[12.5px] font-semibold ${
                  isActive ? 'text-tinte' : 'text-tinte-2'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-flaeche-2' : ''
                    }`}
                  >
                    <Icon />
                  </span>
                  {text}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
