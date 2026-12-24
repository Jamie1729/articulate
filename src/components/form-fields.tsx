import { useId, type ComponentProps, type ReactNode } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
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
  label: ReactNode;
  description?: string;
  value: T;
  onChange: (value: T) => void;
};

export type FieldErrors = ({ message?: string } | undefined)[];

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
  errors,
  min,
  max,
}: FieldProps<number> & { errors?: FieldErrors; min?: number; max?: number }) {
  const id = useId();
  const invalid = !!errors?.length;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={invalid}
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={errors} />
    </Field>
  );
}

export function TextField({
  label,
  description,
  value,
  onChange,
  errors,
  ...props
}: FieldProps<string> & { errors?: FieldErrors } & Omit<
    ComponentProps<"input">,
    "id" | "value" | "onChange"
  >) {
  const id = useId();
  const invalid = !!errors?.length;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={invalid}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={errors} />
    </Field>
  );
}

export function TextareaField({
  label,
  description,
  value,
  onChange,
  errors,
  ...props
}: FieldProps<string> & { errors?: FieldErrors } & Omit<
    ComponentProps<"textarea">,
    "id" | "value" | "onChange"
  >) {
  const id = useId();
  const invalid = !!errors?.length;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        aria-invalid={invalid}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={errors} />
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
