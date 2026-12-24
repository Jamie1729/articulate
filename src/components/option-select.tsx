import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type Option<T extends string = string> = {
  value: T;
  label: string;
  description?: string;
};

export function OptionSelect<T extends string>({
  options,
  value,
  onValueChange,
  placeholder,
  ...triggerProps
}: {
  options: readonly Option<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  placeholder?: string;
  id?: string;
  size?: "sm" | "default";
  className?: string;
  "aria-label"?: string;
}) {
  return (
    // `items` lets the trigger show the label rather than the raw value
    <Select
      items={options}
      value={value}
      onValueChange={(next) => next !== null && onValueChange(next as T)}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
