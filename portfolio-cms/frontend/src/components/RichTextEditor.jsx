import { useRef } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const toolbar = [
  [{ header: [2, 3, false] }],
  ['bold', 'italic', 'underline'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link', 'image'],
  ['clean']
];

export const RichTextEditor = ({ value, onChange }) => {
  const editorRef = useRef(null);

  const handleInsertImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const editor = editorRef.current?.getEditor();
        const range = editor?.getSelection(true);
        const index = range?.index ?? editor?.getLength() ?? 0;
        editor?.insertEmbed(index, 'image', reader.result);
        editor?.setSelection(index + 1);
      };
      reader.readAsDataURL(file);
    };

    input.click();
  };

  return (
    <div className="overflow-hidden rounded-3xl">
      <ReactQuill
        ref={editorRef}
        theme="snow"
        value={value}
        onChange={onChange}
        modules={{
          toolbar: {
            container: toolbar,
            handlers: {
              image: handleInsertImage
            }
          }
        }}
        formats={['header', 'bold', 'italic', 'underline', 'list', 'bullet', 'link', 'image']}
      />
    </div>
  );
};
