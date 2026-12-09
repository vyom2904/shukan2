import { Field } from './Field.jsx';
import { blockDescription, blockFor, flatGroups, SOCIETY_BLOCKS } from '../lib/flats.js';

/**
 * Block select + flat select, limited to the society layout.
 * `onChange` receives { wing, flatNumber }; changing the block clears the flat.
 */
export default function FlatPicker({ wing, flatNumber, onChange, error, idPrefix = 'flat' }) {
  const block = blockFor(wing);
  const groups = flatGroups(wing);
  const current = String(flatNumber || '').toUpperCase();
  const known = groups.some((group) => group.flats.includes(current));

  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Block" htmlFor={`${idPrefix}-wing`}>
        <select
          id={`${idPrefix}-wing`}
          className="input"
          value={block ? block.wing : ''}
          onChange={(event) => onChange({ wing: event.target.value, flatNumber: '' })}
        >
          <option value="">Choose…</option>
          {SOCIETY_BLOCKS.map((item) => (
            <option key={item.wing} value={item.wing}>
              {item.label}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label={block?.type === 'row-house' ? 'House number' : 'Flat number'}
        htmlFor={`${idPrefix}-number`}
        hint={block ? blockDescription(block.wing) : 'Choose a block first'}
        error={error}
      >
        <select
          id={`${idPrefix}-number`}
          className="input"
          disabled={!block && !current}
          value={current}
          onChange={(event) => onChange({ wing: block?.wing || '', flatNumber: event.target.value })}
        >
          <option value="">Choose…</option>
          {current && !known ? <option value={current}>{`${block?.wing || ''}-${current} (not in layout)`}</option> : null}
          {groups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.flats.map((flat) => (
                <option key={flat} value={flat}>
                  {`${block?.wing || ''}-${flat}`}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
    </div>
  );
}
