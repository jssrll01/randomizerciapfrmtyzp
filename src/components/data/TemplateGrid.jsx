import { Calendar, Coins, Dice5, HelpCircle, Sparkles, Users, Utensils } from 'lucide-react';
import { LIST_TEMPLATES } from '../../utils/templates';

const ICONS = { Calendar, Coins, Dice5, HelpCircle, Sparkles, Users, Utensils };

export function TemplateGrid({ onPick }) {
  return (
    <div className="tpl-grid">
      {LIST_TEMPLATES.map((t, i) => {
        const Icon = ICONS[t.icon] || Sparkles;
        return (
          <button key={t.id} type="button" className="tpl" style={{ '--i': i }} onClick={() => onPick(t)}>
            <Icon size={20} aria-hidden="true" />
            <b>{t.name}</b>
            <span>{t.description}</span>
          </button>
        );
      })}
    </div>
  );
}
