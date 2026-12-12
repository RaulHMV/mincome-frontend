import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface ProfileSectionProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}

/** Una tarjeta de la pantalla Perfil y seguridad. */
export default function ProfileSection({ icon: Icon, title, description, children }: ProfileSectionProps) {
  return (
    <section className="rounded-2xl border border-[#EBE7E0] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EBE7E0] bg-[#F1F5F9] text-[#535F68]">
          <Icon className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#202B33]">{title}</h2>
          <p className="text-xs text-[#778089] mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
