import { forwardRef } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FormSelectProps {
  label: string;
  error?: string;
  placeholder?: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange?: (value: string) => void;
}

export const FormSelect = forwardRef<HTMLDivElement, FormSelectProps>(
  ({ label, error, placeholder, options, value, onChange }, ref) => {
    return (
      <div className="space-y-1.5" ref={ref}>
        <Label className="text-sm font-medium text-dark">{label}</Label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger className={cn(
            'h-10 rounded-input border-border bg-white focus:ring-primary focus:ring-1',
            error && 'border-danger'
          )}>
            <SelectValue placeholder={placeholder || 'Select...'} />
          </SelectTrigger>
          <SelectContent className="bg-white border-border">
            {options.map(opt => (
              <SelectItem key={opt.value} value={opt.value} className="cursor-pointer hover:bg-cream">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
FormSelect.displayName = 'FormSelect';
