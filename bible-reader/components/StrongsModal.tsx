import React from 'react';
import Modal from './Modal';
import StrongsView from './StrongsView';

interface Props { isOpen: boolean; onClose: () => void; numbers: string[]; onNavigate: (b: string, c: number, v: number) => void; }

const StrongsModal: React.FC<Props> = ({ isOpen, onClose, numbers, onNavigate }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Word study" size="md">
    <StrongsView numbers={numbers} onNavigate={onNavigate} onClose={onClose} />
  </Modal>
);
export default StrongsModal;
