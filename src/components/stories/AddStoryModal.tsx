import { useState } from 'react';
import { useChatStore } from '../../store/useChatStore';
import { t } from '../../locales';
import { Button, Modal } from '../ui/Modal';

export function AddStoryModal({ image, onClose }: { image: string; onClose: () => void }) {
  const addStory = useChatStore((s) => s.addStory);
  const [caption, setCaption] = useState('');

  const publish = () => {
    addStory(image, caption.trim() || undefined);
    onClose();
  };

  return (
    <Modal
      title={t.stories.addTitle}
      onClose={onClose}
      width={380}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button onClick={publish} data-autofocus>
            {t.stories.publish}
          </Button>
        </>
      }
    >
      <div className="relative mx-auto aspect-[9/16] max-h-[52vh] overflow-hidden rounded-2xl bg-black">
        <img src={image} alt="" className="h-full w-full object-cover" />
        {caption && (
          <p className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-4 text-center text-sm text-white">
            {caption}
          </p>
        )}
      </div>
      <input
        value={caption}
        onChange={(e) => setCaption(e.target.value.slice(0, 120))}
        onKeyDown={(e) => e.key === 'Enter' && publish()}
        placeholder={t.stories.captionPlaceholder}
        aria-label={t.stories.captionPlaceholder}
        className="mt-4 h-11 w-full rounded-xl bg-field px-4 text-sm text-text placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
      />
    </Modal>
  );
}
