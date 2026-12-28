import {
  BarChart3,
  BookOpen,
  Briefcase,
  Clock,
  Code2,
  Compass,
  Cpu,
  Database,
  Globe,
  Kanban,
  Layers,
  Layout,
  Lightbulb,
  Megaphone,
  MessageSquare,
  Mic,
  Palette,
  PenTool,
  Presentation,
  Puzzle,
  SearchCheck,
  Server,
  Smartphone,
  Terminal,
  TrendingUp,
  Users,
} from "lucide-react";

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: CategoryIconProps) {
  switch (name) {
    case "Terminal":
      return <Terminal className={className} aria-hidden="true" />;
    case "Globe":
      return <Globe className={className} aria-hidden="true" />;
    case "Layout":
      return <Layout className={className} aria-hidden="true" />;
    case "Server":
      return <Server className={className} aria-hidden="true" />;
    case "Layers":
      return <Layers className={className} aria-hidden="true" />;
    case "Code2":
      return <Code2 className={className} aria-hidden="true" />;
    case "BarChart3":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "Cpu":
      return <Cpu className={className} aria-hidden="true" />;
    case "PenTool":
      return <PenTool className={className} aria-hidden="true" />;
    case "Palette":
      return <Palette className={className} aria-hidden="true" />;
    case "Megaphone":
      return <Megaphone className={className} aria-hidden="true" />;
    case "Smartphone":
      return <Smartphone className={className} aria-hidden="true" />;
    case "Database":
      return <Database className={className} aria-hidden="true" />;
    case "Mic":
      return <Mic className={className} aria-hidden="true" />;
    case "MessageSquare":
      return <MessageSquare className={className} aria-hidden="true" />;
    case "Compass":
      return <Compass className={className} aria-hidden="true" />;
    case "SearchCheck":
      return <SearchCheck className={className} aria-hidden="true" />;
    case "Puzzle":
      return <Puzzle className={className} aria-hidden="true" />;
    case "Users":
      return <Users className={className} aria-hidden="true" />;
    case "Clock":
      return <Clock className={className} aria-hidden="true" />;
    case "Kanban":
      return <Kanban className={className} aria-hidden="true" />;
    case "Briefcase":
      return <Briefcase className={className} aria-hidden="true" />;
    case "Presentation":
      return <Presentation className={className} aria-hidden="true" />;
    case "Lightbulb":
      return <Lightbulb className={className} aria-hidden="true" />;
    case "TrendingUp":
      return <TrendingUp className={className} aria-hidden="true" />;
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}
