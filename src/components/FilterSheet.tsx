import { Modal, Button } from './ui';
import { OptionPills, type FilterOption } from './FilterDropdown';
import { CATEGORY_LABEL, CATEGORY_ORDER, NEIGHBORHOODS } from '../lib/constants';
import { PRICE_BANDS, countActiveFilters, type Filters } from '../lib/filters';

const bedOptions: FilterOption<string>[] = [
  { value: 'all', label: 'Dhammaan' },
  { value: '1', label: '1+ qol' },
  { value: '2', label: '2+ qol' },
  { value: '3', label: '3+ qol' },
  { value: '4', label: '4+ qol' },
];

export function FilterSheet({
  open,
  onClose,
  filters,
  setFilters,
  resultCount,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  resultCount: number;
  onReset: () => void;
}) {
  const active = countActiveFilters(filters);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Shaandheeyaha"
      description="Hanti ku raadi sida aad rabto"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="outline" className="flex-1" onClick={onReset} disabled={active === 0 && filters.q === ''}>
            Nadiifi
          </Button>
          <Button className="flex-[1.4]" onClick={onClose}>
            Muuji {resultCount} hanti
          </Button>
        </div>
      }
    >
      <div className="space-y-7">
        <OptionPills
          label="Nooca hantida"
          value={filters.type}
          onChange={(v) => setFilters({ type: v as Filters['type'] })}
          options={[
            { value: 'all', label: 'Dhammaan' },
            { value: 'rent', label: 'Kiro' },
            { value: 'sale', label: 'Iib' },
          ]}
        />
        <OptionPills
          label="Qaybta"
          value={filters.category}
          onChange={(v) => setFilters({ category: v as Filters['category'] })}
          options={[{ value: 'all', label: 'Dhammaan' }, ...CATEGORY_ORDER.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
        />
        <OptionPills
          label="Qiimaha"
          value={filters.price}
          onChange={(v) => setFilters({ price: v })}
          options={[
            { value: 'all', label: 'Dhammaan' },
            ...PRICE_BANDS.map((b) => ({ value: b.id, label: `${b.group === 'rent' ? 'Kiro' : 'Iib'} · ${b.label}` })),
          ]}
        />
        <OptionPills label="Qolalka (ugu yaraan)" value={filters.beds} onChange={(v) => setFilters({ beds: v })} options={bedOptions} />
        <OptionPills
          label="Xaafadda"
          value={filters.area}
          onChange={(v) => setFilters({ area: v })}
          options={[{ value: 'all', label: 'Dhammaan' }, ...NEIGHBORHOODS.map((n) => ({ value: n, label: n }))]}
        />
      </div>
      <p className="mt-8 text-xs text-muted">{active} shaandhayn ayaa firfircoon</p>
    </Modal>
  );
}
