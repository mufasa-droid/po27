import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  MessageSquareText,
  Settings,
  Target,
} from "lucide-react";

const iconMap = {
  "/": Compass,
  "/goals": Target,
  "/planner": CalendarDays,
  "/habits": CheckCircle2,
  "/insights": BarChart3,
  "/coach": MessageSquareText,
  "/journal": BookOpen,
  "/settings": Settings,
} as const;

export function NavIcon({
  href,
  className,
}: {
  href: string;
  className?: string;
}) {
  const Icon = iconMap[href as keyof typeof iconMap] ?? Compass;
  return <Icon className={className} aria-hidden="true" />;
}
