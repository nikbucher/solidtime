import type { ColumnDef } from '@tanstack/vue-table';
import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useSortableTable, type SortDirection } from './useSortableTable';

type Row = {
    name: string;
    group: number;
    score?: number;
};

const rows: Row[] = [
    { name: 'Zulu', group: 1, score: 10 },
    { name: 'Alpha', group: 1 },
    { name: 'Bravo', group: 2, score: 20 },
];

function makeColumns(): ColumnDef<Row, unknown>[] {
    return [
        { id: 'name', accessorFn: (row) => row.name },
        { id: 'group', accessorFn: (row) => row.group },
        {
            id: 'score',
            accessorFn: (row) => row.score,
            sortDescFirst: true,
            sortUndefined: 'last',
        },
    ];
}

function setup(options: { tieBreakColumn?: 'name' } = {}) {
    const sortColumn = ref<'name' | 'group' | 'score'>('name');
    const sortDirection = ref<SortDirection>('asc');
    const columns = ref(makeColumns());
    const sortable = useSortableTable({
        data: () => rows,
        columns: () => columns.value,
        sortColumn: () => sortColumn.value,
        sortDirection: () => sortDirection.value,
        ...options,
    });

    return { ...sortable, sortColumn, sortDirection, columns };
}

describe('useSortableTable', () => {
    it('toggles direction for the active column', () => {
        const { nextDirection, sortDirection } = setup();

        expect(nextDirection('name')).toBe('desc');
        sortDirection.value = 'desc';
        expect(nextDirection('name')).toBe('asc');
    });

    it('starts sortDescFirst columns descending and other columns ascending', () => {
        const { nextDirection } = setup();

        expect(nextDirection('score')).toBe('desc');
        expect(nextDirection('group')).toBe('asc');
    });

    it('uses the tie-break only when configured and not already sorting by it', () => {
        const withTieBreak = setup({ tieBreakColumn: 'name' });
        withTieBreak.sortColumn.value = 'group';
        expect(withTieBreak.sortedRows.value.map((row) => row.name)).toEqual([
            'Alpha',
            'Zulu',
            'Bravo',
        ]);

        withTieBreak.sortColumn.value = 'name';
        withTieBreak.sortDirection.value = 'desc';
        expect(withTieBreak.sortedRows.value.map((row) => row.name)).toEqual([
            'Zulu',
            'Bravo',
            'Alpha',
        ]);
    });

    it('preserves input order for ties when no tie-break is configured', () => {
        const withoutTieBreak = setup();
        withoutTieBreak.sortColumn.value = 'group';

        expect(withoutTieBreak.sortedRows.value.map((row) => row.name)).toEqual([
            'Zulu',
            'Alpha',
            'Bravo',
        ]);
    });

    it('keeps undefined values last in both directions', () => {
        const { sortedRows, sortColumn, sortDirection } = setup();
        sortColumn.value = 'score';
        sortDirection.value = 'asc';
        expect(sortedRows.value.map((row) => row.name)).toEqual(['Zulu', 'Bravo', 'Alpha']);

        sortDirection.value = 'desc';
        expect(sortedRows.value.map((row) => row.name)).toEqual(['Bravo', 'Zulu', 'Alpha']);
    });

    it('updates descFirstColumns when the columns getter returns a new list', () => {
        const { columns, descFirstColumns } = setup();
        expect(descFirstColumns.value.has('score')).toBe(true);
        expect(descFirstColumns.value.has('group')).toBe(false);

        columns.value = [
            { id: 'name', accessorFn: (row) => row.name },
            { id: 'group', accessorFn: (row) => row.group, sortDescFirst: true },
            { id: 'score', accessorFn: (row) => row.score },
        ];

        expect(descFirstColumns.value.has('score')).toBe(false);
        expect(descFirstColumns.value.has('group')).toBe(true);
    });
});
