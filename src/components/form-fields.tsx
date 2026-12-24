import { useId, type ComponentProps } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { OptionSelect, type Option } from "@/components/option-select";

type FieldProps<T> = {
  label: string;
  description?: string;
  value: T;
  onChange: (value: T) => void;
};

export function SelectField<T extends string>({
  label,
  description,
  value,
  onChange,
  options,
}: FieldProps<T> & { options: readonly Option<T>[] }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <OptionSelect
        id={id}
        options={options}
        value={value}
        onValueChange={onChange}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function NumberField({
  label,
  description,
  value,
  onChange,
  min,
  max,
}: FieldProps<number> & { min?: number; max?: number }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function TextareaField({
  label,
  description,
  value,
  onChange,
  ...props
}: FieldProps<string> &
  Omit<ComponentProps<"textarea">, "id" | "value" | "onChange">) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function SliderField({
  label,
  value,
  onChange,
  unit,
  min,
  max,
  step,
}: FieldProps<number> & {
  unit: string;
  min: number;
  max: number;
  step: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldTitle id={id} className="w-full justify-between">
        {label}
        <span className="tabular-nums">
          {value} {unit}
        </span>
      </FieldTitle>
      <Slider
        aria-labelledby={id}
        value={[value]}
        onValueChange={(next) => onChange(Array.isArray(next) ? next[0] : next)}
        min={min}
        max={max}
        step={step}
      />
    </Field>
  );
}

/** A bordered on/off setting; clicking anywhere in the box toggles it. */
export function SwitchField({
  label,
  description,
  value,
  onChange,
}: FieldProps<boolean>) {
  const id = useId();
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle>{label}</FieldTitle>
          {description && <FieldDescription>{description}</FieldDescription>}
        </FieldContent>
        <Switch id={id} checked={value} onCheckedChange={onChange} />
      </Field>
    </FieldLabel>
  );
}

/** A choice between a few options, each a bordered box with its description. */
export function RadioField<T extends string>({
  label,
  value,
  onChange,
  options,
}: FieldProps<T> & { options: readonly Option<T>[] }) {
  const id = useId();
  return (
    <Field>
      <FieldTitle id={id}>{label}</FieldTitle>
      <RadioGroup
        aria-labelledby={id}
        value={value}
        onValueChange={(next) => onChange(next as T)}
      >
        {options.map((option) => (
          <FieldLabel key={option.value} htmlFor={`${id}-${option.value}`}>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldTitle>{option.label}</FieldTitle>
                {option.description && (
                  <FieldDescription>{option.description}</FieldDescription>
                )}
              </FieldContent>
              <RadioGroupItem
                value={option.value}
                id={`${id}-${option.value}`}
              />
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </Field>
  );
}
