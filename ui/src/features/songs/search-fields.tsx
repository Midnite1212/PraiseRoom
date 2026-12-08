import { useTranslation } from 'react-i18next';

import { FilterToggle } from '@/components/page/filter-sheet';

import { SEARCH_FIELDS, type SearchField } from './song-search';

// Chips under the search box that pick where the keyword is matched; none picked means everywhere.
export function SearchFields({
  value,
  onChange,
}: {
  value: readonly SearchField[];
  onChange: (fields: SearchField[]) => void;
}) {
  const { t } = useTranslation();
  const toggle = (field: SearchField) => {
    const next = SEARCH_FIELDS.filter((item) => (item === field) !== value.includes(item));
    onChange(next.length === SEARCH_FIELDS.length ? [] : next);
  };
  return (
    <fieldset
      aria-label={t('songs.searchIn.label')}
      className="no-scrollbar -mx-1 mt-1.5 flex min-w-0 gap-1.5 overflow-x-auto border-0 px-1 py-1"
    >
      <FilterToggle pressed={value.length === 0} onToggle={() => onChange([])}>
        {t('songs.searchIn.all')}
      </FilterToggle>
      {SEARCH_FIELDS.map((field) => (
        <FilterToggle key={field} pressed={value.includes(field)} onToggle={() => toggle(field)}>
          {t(`songs.searchIn.${field}`)}
        </FilterToggle>
      ))}
    </fieldset>
  );
}
