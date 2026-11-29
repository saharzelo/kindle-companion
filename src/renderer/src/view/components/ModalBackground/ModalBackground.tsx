import "./ModalBackground.css"

function ModalBackground({ onClick }: { onClick: () => void }) {
    return <div className="modal-bg" onClick={onClick}></div>;
}

export default ModalBackground;
