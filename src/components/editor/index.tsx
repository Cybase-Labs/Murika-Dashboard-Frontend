import { Editor as TinyMCEditor, IAllProps } from '@tinymce/tinymce-react';
// Ensure to import tinymce first as other components expect
// a global variable `tinymce` to exist
import 'tinymce/tinymce';
// DOM model
import 'tinymce/models/dom/model'
// Theme
import 'tinymce/themes/silver';
// Toolbar icons
import 'tinymce/icons/default';
// Editor styles
import 'tinymce/skins/ui/oxide/skin';
// Content styles, including inline UI like fake cursors
import 'tinymce/skins/content/default/content';
import 'tinymce/skins/ui/oxide/content';

// Import plugins
import 'tinymce/plugins/anchor';
import 'tinymce/plugins/advlist';
import 'tinymce/plugins/autolink';
import 'tinymce/plugins/charmap';
import 'tinymce/plugins/code';
import 'tinymce/plugins/media';
import 'tinymce/plugins/visualblocks';
import 'tinymce/plugins/fullscreen';
import 'tinymce/plugins/insertdatetime';
import 'tinymce/plugins/preview';
import 'tinymce/plugins/help';
// Include resources that a plugin lazy-loads at the run-time
import 'tinymce/plugins/help/js/i18n/keynav/en';
import 'tinymce/plugins/image';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/searchreplace';
import 'tinymce/plugins/table';
import 'tinymce/plugins/wordcount';
import './style.css';

export function RichTextEditor(props: IAllProps) {
  return (
    <div className='main-editor-container'>
      <TinyMCEditor
        licenseKey='gpl'
        value={typeof props.value === 'string' ? props.value : (typeof props.initialValue === 'string' ? props.initialValue : '')}
        init={{
          height: '100%',
          menubar: true,
          placeholder: 'Type to edit...',
          plugins: [
            'advlist', 'autolink', 'lists', 'link', 'image', 'charmap',
            'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
            'insertdatetime', 'media', 'table', 'preview', 'help', 'wordcount'
          ],
          toolbar: 'undo redo | blocks | ' +
            'bold italic forecolor | alignleft aligncenter ' +
            'alignright alignjustify | bullist numlist outdent indent | ' +
            'removeformat | help',
          content_style: [
            'body {',
            '  font-family: Helvetica, Arial, sans-serif;',
            '  font-size: 14px;',
            '  color: #111827;',
            '  background-color: #ffffff;',
            '}',
          ].join(' ')
        }}
        {...props}
      />
    </div>
  );
}
