import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActionBoxProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick?: () => void;
  className?: string;
  variant?: "default" | "primary" | "accent";
}

export const ActionBox = ({ 
  icon: Icon, 
  title, 
  description, 
  onClick, 
  className,
  variant = "default" 
}: ActionBoxProps) => {
  const variants = {
    default: "action-box",
    primary: "action-box border-primary/30 bg-primary/5",
    accent: "action-box border-accent/30 bg-accent/5"
  };

  return (
    <div 
      className={cn(variants[variant], "group", className)} 
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      <div className="action-box-icon group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="action-box-title">{title}</h3>
      <p className="action-box-description">{description}</p>
    </div>
  );
};