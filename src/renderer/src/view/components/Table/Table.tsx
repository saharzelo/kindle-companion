import ViewSvg from '../../public/icons/zoom.svg?react';
import './Table.css';

type Row = object;

interface TableProps<T extends Row> {
    tableData: T[] | undefined;
    tableHeaders: string[];
    enableActions?: boolean;
    onClick?: (item: T) => void;
}

function Table<T extends Row>({ tableData, tableHeaders, enableActions = false, onClick }: TableProps<T>) {
    const data = tableData;

    const renderHeaders = () => {
        return tableHeaders.map((header, index) => <th key={index}>{header.toUpperCase()}</th>);
    };

    const renderBody = () => {
        if (!data || data.length === 0) {
            return null;
        }

        return data.map((item, index) => (
            <tr key={index}>
                {Object.entries(item).map(([key, value]) => (
                    <td key={key}>{value as React.ReactNode}</td>
                ))}
                {enableActions &&
                    (<td className="operation">
                        <ViewSvg onClick={() => onClick?.(item)} />
                    </td>
                    )}

            </tr>
        ));
    };

    return (
        <table className="book-info-table">
            <thead>
                <tr>{renderHeaders()}</tr>
            </thead>
            <tbody>{renderBody()}</tbody>
        </table>
    );
}

export default Table;
