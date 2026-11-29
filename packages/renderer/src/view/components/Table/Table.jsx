import { ReactComponent as ViewSvg } from '../../public/icons/zoom.svg';
import './Table.css';

function Table({ tableData, tableHeaders, enableActions = false, onClick }) {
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
                {Object.keys(item).map((key) => (
                    <td key={key}>{item[key]}</td>
                ))}
                {enableActions &&
                    (<td className="operation">
                        <ViewSvg onClick={() => onClick(item)} />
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
