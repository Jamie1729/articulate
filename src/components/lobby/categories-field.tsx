import {
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { SwitchField, type FieldErrors } from "@/components/form-fields";
import type { LobbySettings } from "@/lib/types";
import { CATEGORIES } from "./settings-options";

export function CategoriesField({
  value,
  onChange,
  errors,
}: {
  value: LobbySettings["categories"];
  onChange: (value: LobbySettings["categories"]) => void;
  errors?: FieldErrors;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Categories</FieldLegend>
      <FieldDescription>At least one must be enabled</FieldDescription>
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIES.map((category) => (
          <SwitchField
            key={category}
            label={category}
            value={value[category]}
            onChange={(on) => onChange({ ...value, [category]: on })}
          />
        ))}
      </div>
      <FieldError errors={errors} />
    </FieldSet>
  );
}
