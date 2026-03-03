"use client";

import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileCogIcon,
  FileIcon,
  FileTextIcon,
  FileVideoIcon,
} from "lucide-react";
import {
  Direction as DirectionPrimitive,
  Slot as SlotPrimitive,
} from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { useAsRef } from "@/hooks/use-as-ref";
import { useLazyRef } from "@/hooks/use-lazy-ref";

export interface UploadedFileDTO {
  id: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
  file?: File; // Optional File object for previewing before/after upload completes
}

const ROOT_NAME = "FileUpload";
const DROPZONE_NAME = "FileUploadDropzone";
const TRIGGER_NAME = "FileUploadTrigger";
const LIST_NAME = "FileUploadList";
const ITEM_NAME = "FileUploadItem";
const ITEM_PREVIEW_NAME = "FileUploadItemPreview";
const ITEM_METADATA_NAME = "FileUploadItemMetadata";
const ITEM_PROGRESS_NAME = "FileUploadItemProgress";
const ITEM_DELETE_NAME = "FileUploadItemDelete";
const CLEAR_NAME = "FileUploadClear";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${sizes[i]}`;
}

const generateId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 9);

function getFileIcon(dto: UploadedFileDTO) {
  const type = dto.mimeType || "";
  const extension = dto.originalName.split(".").pop()?.toLowerCase() ?? "";

  if (type.startsWith("video/")) return <FileVideoIcon />;
  if (type.startsWith("audio/")) return <FileAudioIcon />;
  if (type.startsWith("text/") || ["txt", "md", "rtf", "pdf"].includes(extension)) return <FileTextIcon />;
  if (["html", "css", "js", "jsx", "ts", "tsx", "json", "xml", "php", "py", "rb", "java", "c", "cpp", "cs"].includes(extension)) return <FileCodeIcon />;
  if (["zip", "rar", "7z", "tar", "gz", "bz2"].includes(extension)) return <FileArchiveIcon />;
  if (["exe", "msi", "app", "apk", "deb", "rpm"].includes(extension) || type.startsWith("application/")) return <FileCogIcon />;

  return <FileIcon />;
}

type Direction = "ltr" | "rtl";

interface FileState {
  dto: UploadedFileDTO;
  progress: number;
  error?: string;
  status: "idle" | "uploading" | "error" | "success";
}

interface StoreState {
  files: Map<string, FileState>; // Keyed strictly by UploadedFileDTO.id
  dragOver: boolean;
  invalid: boolean;
}

type StoreAction =
  | { type: "ADD_FILES"; dtos: UploadedFileDTO[] }
  | { type: "SET_FILES"; dtos: UploadedFileDTO[] }
  | { type: "SET_PROGRESS"; id: string; progress: number }
  | { type: "SET_SUCCESS"; id: string }
  | { type: "SET_ERROR"; id: string; error: string }
  | { type: "REMOVE_FILE"; id: string }
  | { type: "SET_DRAG_OVER"; dragOver: boolean }
  | { type: "SET_INVALID"; invalid: boolean }
  | { type: "CLEAR" };

type Store = {
  getState: () => StoreState;
  dispatch: (action: StoreAction) => void;
  subscribe: (listener: () => void) => () => void;
};

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useStore<TValue>(selector: (state: StoreState) => TValue): TValue {
  const store = useStoreContext("useStore");
  const lastValueRef = useLazyRef<{ value: TValue; state: StoreState } | null>(() => null);

  const getSnapshot = React.useCallback(() => {
    const state = store.getState();
    const prevValue = lastValueRef.current;

    if (prevValue && prevValue.state === state) return prevValue.value;

    const nextValue = selector(state);
    lastValueRef.current = { value: nextValue, state };
    return nextValue;
  }, [store, selector, lastValueRef]);

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

interface FileUploadContextValue {
  inputId: string;
  dropzoneId: string;
  listId: string;
  labelId: string;
  disabled: boolean;
  dir: Direction;
  inputRef: React.RefObject<HTMLInputElement | null>;
  localUrls: Set<string>; // Tracks generated blob URLs for cleanup
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(null);

function useFileUploadContext(consumerName: string) {
  const context = React.useContext(FileUploadContext);
  if (!context) throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  return context;
}

export interface FileUploadProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "value" | "onChange"> {
  value?: UploadedFileDTO[];
  defaultValue?: UploadedFileDTO[];
  onValueChange?: (files: UploadedFileDTO[]) => void;
  onAccept?: (files: UploadedFileDTO[]) => void;
  onFileAccept?: (file: UploadedFileDTO) => void;
  onFileReject?: (file: UploadedFileDTO, message: string) => void;
  onFileValidate?: (file: UploadedFileDTO) => string | null | undefined;
  onUpload?: (
    files: UploadedFileDTO[],
    options: {
      onProgress: (file: UploadedFileDTO, progress: number) => void;
      onSuccess: (file: UploadedFileDTO) => void;
      onError: (file: UploadedFileDTO, error: Error) => void;
    },
  ) => Promise<void> | void;
  accept?: string;
  maxFiles?: number;
  maxSize?: number;
  dir?: Direction;
  label?: string;
  name?: string;
  asChild?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  multiple?: boolean;
  required?: boolean;
}

function FileUpload(props: FileUploadProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    onAccept,
    onFileAccept,
    onFileReject,
    onFileValidate,
    onUpload,
    accept,
    maxFiles,
    maxSize,
    dir: dirProp,
    label,
    name,
    asChild,
    disabled = false,
    invalid = false,
    multiple = false,
    required = false,
    children,
    className,
    ...rootProps
  } = props;

  const inputId = React.useId();
  const dropzoneId = React.useId();
  const listId = React.useId();
  const labelId = React.useId();

  const dir = DirectionPrimitive.useDirection(dirProp);
  const listeners = useLazyRef(() => new Set<() => void>()).current;
  const files = useLazyRef<Map<string, FileState>>(() => new Map()).current;
  const localUrls = useLazyRef(() => new Set<string>()).current;
  const fetchedFilesRef = React.useRef(new Map<string, File>()); // Cache for constructed Files
  const inputRef = React.useRef<HTMLInputElement>(null);
  const isControlled = value !== undefined;

  const propsRef = useAsRef({
    onValueChange,
    onAccept,
    onFileAccept,
    onFileReject,
    onFileValidate,
    onUpload,
  });

  const store = React.useMemo<Store>(() => {
    let state: StoreState = { files, dragOver: false, invalid };

    function reducer(state: StoreState, action: StoreAction): StoreState {
      switch (action.type) {
        case "ADD_FILES": {
          for (const dto of action.dtos) {
            files.set(dto.id, {
              dto,
              progress: 0,
              status: "idle",
            });
          }

          if (propsRef.current.onValueChange) {
            propsRef.current.onValueChange(Array.from(files.values()).map((s) => s.dto));
          }
          return { ...state, files: new Map(files) };
        }

        case "SET_FILES": {
          const newFilesMap = new Map<string, FileState>();
          for (const dto of action.dtos) {
            const existingState = files.get(dto.id);
            if (existingState) {
              newFilesMap.set(dto.id, { ...existingState, dto });
            } else {
              newFilesMap.set(dto.id, {
                dto,
                progress: 100,
                status: "success",
              });
            }
          }

          // Cleanup unused local URLs
          for (const [id, oldState] of files.entries()) {
            if (!newFilesMap.has(id) && oldState.dto.url && localUrls.has(oldState.dto.url)) {
              URL.revokeObjectURL(oldState.dto.url);
              localUrls.delete(oldState.dto.url);
            }
          }

          files.clear();
          for (const [k, v] of newFilesMap) files.set(k, v);
          return { ...state, files: new Map(files) };
        }

        case "SET_PROGRESS": {
          const fileState = files.get(action.id);
          if (fileState) {
            files.set(action.id, { ...fileState, progress: action.progress, status: "uploading" });
          }
          return { ...state, files: new Map(files) };
        }

        case "SET_SUCCESS": {
          const fileState = files.get(action.id);
          if (fileState) {
            files.set(action.id, { ...fileState, progress: 100, status: "success" });
          }
          return { ...state, files: new Map(files) };
        }

        case "SET_ERROR": {
          const fileState = files.get(action.id);
          if (fileState) {
            files.set(action.id, { ...fileState, error: action.error, status: "error" });
          }
          return { ...state, files: new Map(files) };
        }

        case "REMOVE_FILE": {
          const fileState = files.get(action.id);
          if (fileState?.dto.url && localUrls.has(fileState.dto.url)) {
            URL.revokeObjectURL(fileState.dto.url);
            localUrls.delete(fileState.dto.url);
          }
          files.delete(action.id);

          if (propsRef.current.onValueChange) {
            propsRef.current.onValueChange(Array.from(files.values()).map((s) => s.dto));
          }
          return { ...state, files: new Map(files) };
        }

        case "SET_DRAG_OVER":
          return { ...state, dragOver: action.dragOver };
        case "SET_INVALID":
          return { ...state, invalid: action.invalid };

        case "CLEAR": {
          for (const fileState of files.values()) {
            if (fileState.dto.url && localUrls.has(fileState.dto.url)) {
              URL.revokeObjectURL(fileState.dto.url);
              localUrls.delete(fileState.dto.url);
            }
          }
          files.clear();
          if (propsRef.current.onValueChange) propsRef.current.onValueChange([]);
          return { ...state, files: new Map(), invalid: false };
        }
        default:
          return state;
      }
    }

    return {
      getState: () => state,
      dispatch: (action) => {
        state = reducer(state, action);
        for (const listener of listeners) listener();
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }, [listeners, files, invalid, propsRef, localUrls]);

  const acceptTypes = React.useMemo(() => accept?.split(",").map((t) => t.trim()) ?? null, [accept]);

  const onProgress = useLazyRef(() => {
    let frame = 0;
    return (dto: UploadedFileDTO, progress: number) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        store.dispatch({
          type: "SET_PROGRESS",
          id: dto.id,
          progress: Math.min(Math.max(0, progress), 100),
        });
      });
    };
  }).current;

  // Process incoming external values (sync fallback + async fetch for missing Files)
  const processValues = React.useCallback(
    async (rawDtos: UploadedFileDTO[]) => {
      // 1. Synchronous mapping to prevent UI flickering. We create an empty file if needed.
      const initialDtos = rawDtos.map((dto) => {
        const cachedFile = fetchedFilesRef.current.get(dto.id);
        const fallbackFile = new File([], dto.originalName || dto.fileName, { type: dto.mimeType || "application/octet-stream" });
        return {
          ...dto,
          file: dto.file || cachedFile || fallbackFile,
        };
      });

      store.dispatch({ type: "SET_FILES", dtos: initialDtos });

      // 2. Async background fetch for URLs to reconstruct real File objects
      const needsFetch = rawDtos.filter((dto) => !dto.file && dto.url && !fetchedFilesRef.current.has(dto.id));

      if (needsFetch.length > 0) {
        const updatedDtos = await Promise.all(
          initialDtos.map(async (dto) => {
            const shouldFetch = needsFetch.find((n) => n.id === dto.id);
            if (shouldFetch && dto.url) {
              try {
                const res = await fetch(dto.url);
                const blob = await res.blob();
                const fetchedFile = new File([blob], dto.originalName || dto.fileName, { type: dto.mimeType || blob.type });
                fetchedFilesRef.current.set(dto.id, fetchedFile);
                return { ...dto, file: fetchedFile };
              } catch (e) {
                console.warn(`Failed to fetch file for preview from ${dto.url}`, e);
                return dto; // Keep the fallback empty file
              }
            }
            return dto;
          })
        );
        store.dispatch({ type: "SET_FILES", dtos: updatedDtos });
      }
    },
    [store]
  );

  React.useEffect(() => {
    if (isControlled) {
      processValues(value || []);
    } else if (defaultValue && defaultValue.length > 0 && !store.getState().files.size) {
      processValues(defaultValue);
    }
  }, [value, defaultValue, isControlled, processValues, store]);

  React.useEffect(() => {
    return () => {
      for (const url of localUrls) URL.revokeObjectURL(url);
    };
  }, [localUrls]);

  const onFilesUpload = React.useCallback(
    async (dtos: UploadedFileDTO[]) => {
      try {
        for (const dto of dtos) store.dispatch({ type: "SET_PROGRESS", id: dto.id, progress: 0 });

        if (propsRef.current.onUpload) {
          await propsRef.current.onUpload(dtos, {
            onProgress,
            onSuccess: (dto) => store.dispatch({ type: "SET_SUCCESS", id: dto.id }),
            onError: (dto, error) => {
              store.dispatch({ type: "SET_ERROR", id: dto.id, error: error.message ?? "Upload failed" });
            },
          });
        } else {
          for (const dto of dtos) store.dispatch({ type: "SET_SUCCESS", id: dto.id });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Upload failed";
        for (const dto of dtos) store.dispatch({ type: "SET_ERROR", id: dto.id, error: errorMessage });
      }
    },
    [store, propsRef, onProgress]
  );

  const onFilesChange = React.useCallback(
    (originalFiles: File[]) => {
      if (disabled) return;

      // Immediately map native JS File objects to our UploadedFileDTO model
      let dtosToProcess: UploadedFileDTO[] = originalFiles.map((file) => {
        const url = URL.createObjectURL(file);
        localUrls.add(url);
        return {
          id: generateId(),
          originalName: file.name,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          url: url,
          file: file,
        };
      });

      let isInvalid = false;

      if (maxFiles) {
        const currentCount = store.getState().files.size;
        const remainingSlotCount = Math.max(0, maxFiles - currentCount);

        if (remainingSlotCount < dtosToProcess.length) {
          const rejectedDtos = dtosToProcess.slice(remainingSlotCount);
          isInvalid = true;
          dtosToProcess = dtosToProcess.slice(0, remainingSlotCount);

          for (const dto of rejectedDtos) {
            let rejectionMessage = `Maximum ${maxFiles} files allowed`;
            if (propsRef.current.onFileValidate) {
              const validationMessage = propsRef.current.onFileValidate(dto);
              if (validationMessage) rejectionMessage = validationMessage;
            }
            propsRef.current.onFileReject?.(dto, rejectionMessage);
          }
        }
      }

      const acceptedDtos: UploadedFileDTO[] = [];
      const rejectedDtos: { dto: UploadedFileDTO; message: string }[] = [];

      for (const dto of dtosToProcess) {
        let rejected = false;
        let rejectionMessage = "";

        if (propsRef.current.onFileValidate) {
          const validationMessage = propsRef.current.onFileValidate(dto);
          if (validationMessage) {
            rejectionMessage = validationMessage;
            propsRef.current.onFileReject?.(dto, rejectionMessage);
            rejected = true;
            isInvalid = true;
            continue;
          }
        }

        if (acceptTypes) {
          const fileType = dto.mimeType || "";
          const fileExtension = `.${dto.originalName.split(".").pop()}`;

          if (
            !acceptTypes.some(
              (type) =>
                type === fileType ||
                type === fileExtension ||
                (type.includes("/*") && fileType.startsWith(type.replace("/*", "/")))
            )
          ) {
            rejectionMessage = "File type not accepted";
            propsRef.current.onFileReject?.(dto, rejectionMessage);
            rejected = true;
            isInvalid = true;
          }
        }

        if (maxSize && dto.fileSize > maxSize) {
          rejectionMessage = "File too large";
          propsRef.current.onFileReject?.(dto, rejectionMessage);
          rejected = true;
          isInvalid = true;
        }

        if (!rejected) {
          acceptedDtos.push(dto);
        } else {
          rejectedDtos.push({ dto, message: rejectionMessage });
        }
      }

      if (isInvalid) {
        store.dispatch({ type: "SET_INVALID", invalid: isInvalid });
        setTimeout(() => store.dispatch({ type: "SET_INVALID", invalid: false }), 2000);
      }

      if (acceptedDtos.length > 0) {
        store.dispatch({ type: "ADD_FILES", dtos: acceptedDtos });

        if (isControlled && propsRef.current.onValueChange) {
          const currentFiles = Array.from(store.getState().files.values()).map((f) => f.dto);
          propsRef.current.onValueChange([...currentFiles]);
        }

        if (propsRef.current.onAccept) propsRef.current.onAccept(acceptedDtos);
        for (const dto of acceptedDtos) propsRef.current.onFileAccept?.(dto);

        if (propsRef.current.onUpload) {
          requestAnimationFrame(() => onFilesUpload(acceptedDtos));
        }
      }
    },
    [store, isControlled, propsRef, onFilesUpload, maxFiles, acceptTypes, maxSize, disabled, localUrls]
  );

  const onInputChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []);
      onFilesChange(files);
      event.target.value = "";
    },
    [onFilesChange]
  );

  const contextValue = React.useMemo<FileUploadContextValue>(
    () => ({ dropzoneId, inputId, listId, labelId, dir, disabled, inputRef, localUrls }),
    [dropzoneId, inputId, listId, labelId, dir, disabled, localUrls]
  );

  const RootPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <StoreContext.Provider value={store}>
      <FileUploadContext.Provider value={contextValue}>
        <RootPrimitive
          data-disabled={disabled ? "" : undefined}
          data-slot="file-upload"
          dir={dir}
          {...rootProps}
          className={cn("relative flex flex-col gap-2", className)}
        >
          {children}
          <input
            type="file"
            id={inputId}
            aria-labelledby={labelId}
            aria-describedby={dropzoneId}
            ref={inputRef}
            tabIndex={-1}
            accept={accept}
            name={name}
            className="sr-only"
            disabled={disabled}
            multiple={multiple}
            required={required}
            onChange={onInputChange}
          />
          <div id={labelId} className="sr-only">
            {label ?? "File upload"}
          </div>
        </RootPrimitive>
      </FileUploadContext.Provider>
    </StoreContext.Provider>
  );
}

interface FileUploadDropzoneProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

function FileUploadDropzone(props: FileUploadDropzoneProps) {
  const {
    asChild,
    className,
    onClick: onClickProp,
    onDragOver: onDragOverProp,
    onDragEnter: onDragEnterProp,
    onDragLeave: onDragLeaveProp,
    onDrop: onDropProp,
    onPaste: onPasteProp,
    onKeyDown: onKeyDownProp,
    ...dropzoneProps
  } = props;

  const context = useFileUploadContext(DROPZONE_NAME);
  const store = useStoreContext(DROPZONE_NAME);
  const dragOver = useStore((state) => state.dragOver);
  const invalid = useStore((state) => state.invalid);

  const propsRef = useAsRef({
    onClick: onClickProp,
    onDragOver: onDragOverProp,
    onDragEnter: onDragEnterProp,
    onDragLeave: onDragLeaveProp,
    onDrop: onDropProp,
    onPaste: onPasteProp,
    onKeyDown: onKeyDownProp,
  });

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;
      const target = event.target;
      const isFromTrigger = target instanceof HTMLElement && target.closest('[data-slot="file-upload-trigger"]');
      if (!isFromTrigger) context.inputRef.current?.click();
    },
    [context.inputRef, propsRef]
  );

  const onDragOver = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragOver?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      store.dispatch({ type: "SET_DRAG_OVER", dragOver: true });
    },
    [store, propsRef]
  );

  const onDragEnter = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragEnter?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      store.dispatch({ type: "SET_DRAG_OVER", dragOver: true });
    },
    [store, propsRef]
  );

  const onDragLeave = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragLeave?.(event);
      if (event.defaultPrevented) return;
      const relatedTarget = event.relatedTarget;
      if (relatedTarget && relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget)) return;
      event.preventDefault();
      store.dispatch({ type: "SET_DRAG_OVER", dragOver: false });
    },
    [store, propsRef]
  );

  const onDrop = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDrop?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      store.dispatch({ type: "SET_DRAG_OVER", dragOver: false });
      const files = Array.from(event.dataTransfer.files);
      const inputElement = context.inputRef.current;
      if (!inputElement) return;
      const dataTransfer = new DataTransfer();
      for (const file of files) dataTransfer.items.add(file);
      inputElement.files = dataTransfer.files;
      inputElement.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [store, context.inputRef, propsRef]
  );

  const onPaste = React.useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>) => {
      propsRef.current.onPaste?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      store.dispatch({ type: "SET_DRAG_OVER", dragOver: false });
      const items = event.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item?.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length === 0) return;
      const inputElement = context.inputRef.current;
      if (!inputElement) return;
      const dataTransfer = new DataTransfer();
      for (const file of files) dataTransfer.items.add(file);
      inputElement.files = dataTransfer.files;
      inputElement.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [store, context.inputRef, propsRef]
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      propsRef.current.onKeyDown?.(event);
      if (!event.defaultPrevented && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        context.inputRef.current?.click();
      }
    },
    [context.inputRef, propsRef]
  );

  const DropzonePrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <DropzonePrimitive
      role="region"
      id={context.dropzoneId}
      aria-controls={`${context.inputId} ${context.listId}`}
      aria-disabled={context.disabled}
      aria-invalid={invalid}
      data-disabled={context.disabled ? "" : undefined}
      data-dragging={dragOver ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      data-slot="file-upload-dropzone"
      dir={context.dir}
      tabIndex={context.disabled ? undefined : 0}
      {...dropzoneProps}
      className={cn(
        "relative flex select-none flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 outline-none transition-colors hover:bg-accent/30 focus-visible:border-ring/50 data-disabled:pointer-events-none data-dragging:border-primary/30 data-invalid:border-destructive data-dragging:bg-accent/30 data-invalid:ring-destructive/20",
        className
      )}
      onClick={onClick}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
    />
  );
}

interface FileUploadTriggerProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

function FileUploadTrigger(props: FileUploadTriggerProps) {
  const { asChild, onClick: onClickProp, ...triggerProps } = props;
  const context = useFileUploadContext(TRIGGER_NAME);
  const propsRef = useAsRef({ onClick: onClickProp });

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;
      context.inputRef.current?.click();
    },
    [context.inputRef, propsRef]
  );

  const TriggerPrimitive = asChild ? SlotPrimitive.Slot : "button";

  return (
    <TriggerPrimitive
      type="button"
      aria-controls={context.inputId}
      data-disabled={context.disabled ? "" : undefined}
      data-slot="file-upload-trigger"
      {...triggerProps}
      disabled={context.disabled}
      onClick={onClick}
    />
  );
}

interface FileUploadListProps extends React.ComponentProps<"div"> {
  orientation?: "horizontal" | "vertical";
  asChild?: boolean;
  forceMount?: boolean;
}

function FileUploadList(props: FileUploadListProps) {
  const { className, orientation = "vertical", asChild, forceMount, ...listProps } = props;
  const context = useFileUploadContext(LIST_NAME);
  const fileCount = useStore((state) => state.files.size);
  const shouldRender = forceMount || fileCount > 0;

  if (!shouldRender) return null;
  const ListPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <ListPrimitive
      role="list"
      id={context.listId}
      aria-orientation={orientation}
      data-orientation={orientation}
      data-slot="file-upload-list"
      data-state={shouldRender ? "active" : "inactive"}
      dir={context.dir}
      {...listProps}
      className={cn(
        "data-[state=inactive]:fade-out-0 data-[state=active]:fade-in-0 data-[state=inactive]:slide-out-to-top-2 data-[state=active]:slide-in-from-top-2 flex flex-col gap-2 data-[state=active]:animate-in data-[state=inactive]:animate-out",
        orientation === "horizontal" && "flex-row overflow-x-auto p-1.5",
        className
      )}
    />
  );
}

interface FileUploadItemContextValue {
  id: string;
  fileState: FileState | undefined;
  nameId: string;
  sizeId: string;
  statusId: string;
  messageId: string;
}

const FileUploadItemContext = React.createContext<FileUploadItemContextValue | null>(null);

function useFileUploadItemContext(consumerName: string) {
  const context = React.useContext(FileUploadItemContext);
  if (!context) throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  return context;
}

interface FileUploadItemProps extends Omit<React.ComponentProps<"div">, "value"> {
  value: UploadedFileDTO | string; // Accept the DTO or just the ID for flexibility
  asChild?: boolean;
}

function FileUploadItem(props: FileUploadItemProps) {
  const { value, asChild, className, ...itemProps } = props;

  const resolvedId = typeof value === "string" ? value : value.id;
  const id = React.useId();
  const statusId = `${id}-status`;
  const nameId = `${id}-name`;
  const sizeId = `${id}-size`;
  const messageId = `${id}-message`;

  const context = useFileUploadContext(ITEM_NAME);
  const fileState = useStore((state) => state.files.get(resolvedId));
  const fileCount = useStore((state) => state.files.size);
  const fileIndex = useStore((state) => {
    const files = Array.from(state.files.keys());
    return files.indexOf(resolvedId) + 1;
  });

  const itemContext = React.useMemo(
    () => ({ id: resolvedId, fileState, nameId, sizeId, statusId, messageId }),
    [resolvedId, fileState, statusId, nameId, sizeId, messageId]
  );

  if (!fileState) return null;

  const statusText = fileState.error
    ? `Error: ${fileState.error}`
    : fileState.status === "uploading"
      ? `Uploading: ${fileState.progress}% complete`
      : fileState.status === "success"
        ? "Upload complete"
        : "Ready to upload";

  const ItemPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <FileUploadItemContext.Provider value={itemContext}>
      <ItemPrimitive
        role="listitem"
        id={id}
        aria-setsize={fileCount}
        aria-posinset={fileIndex}
        aria-describedby={`${nameId} ${sizeId} ${statusId} ${fileState.error ? messageId : ""}`}
        aria-labelledby={nameId}
        data-slot="file-upload-item"
        dir={context.dir}
        {...itemProps}
        className={cn("relative flex items-center gap-2.5 rounded-md border p-3", className)}
      >
        {props.children}
        <span id={statusId} className="sr-only">
          {statusText}
        </span>
      </ItemPrimitive>
    </FileUploadItemContext.Provider>
  );
}

interface FileUploadItemPreviewProps extends React.ComponentProps<"div"> {
  render?: (file: UploadedFileDTO, fallback: () => React.ReactNode) => React.ReactNode;
  asChild?: boolean;
}

function FileUploadItemPreview(props: FileUploadItemPreviewProps) {
  const { render, asChild, children, className, ...previewProps } = props;
  const itemContext = useFileUploadItemContext(ITEM_PREVIEW_NAME);

  const getDefaultRender = React.useCallback((dto: UploadedFileDTO) => {
    if (dto.mimeType?.startsWith("image/") && dto.url) {
      return <img src={dto.url} alt={dto.originalName} className="size-full object-cover" />;
    }
    return getFileIcon(dto);
  }, []);

  const onPreviewRender = React.useCallback(
    (dto: UploadedFileDTO) => {
      if (render) return render(dto, () => getDefaultRender(dto));
      return getDefaultRender(dto);
    },
    [render, getDefaultRender]
  );

  if (!itemContext.fileState) return null;

  const ItemPreviewPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <ItemPreviewPrimitive
      aria-labelledby={itemContext.nameId}
      data-slot="file-upload-preview"
      {...previewProps}
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded border bg-accent/50 [&>svg]:size-10",
        className
      )}
    >
      {onPreviewRender(itemContext.fileState.dto)}
      {children}
    </ItemPreviewPrimitive>
  );
}

interface FileUploadItemMetadataProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
  size?: "default" | "sm";
}

function FileUploadItemMetadata(props: FileUploadItemMetadataProps) {
  const { asChild, size = "default", children, className, ...metadataProps } = props;
  const context = useFileUploadContext(ITEM_METADATA_NAME);
  const itemContext = useFileUploadItemContext(ITEM_METADATA_NAME);

  if (!itemContext.fileState) return null;

  const dto = itemContext.fileState.dto;
  const ItemMetadataPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <ItemMetadataPrimitive
      data-slot="file-upload-metadata"
      dir={context.dir}
      {...metadataProps}
      className={cn("flex min-w-0 flex-1 flex-col", className)}
    >
      {children ?? (
        <>
          <span
            id={itemContext.nameId}
            className={cn("truncate font-medium text-sm", size === "sm" && "font-normal text-[13px] leading-snug")}
          >
            {dto.originalName}
          </span>
          <span
            id={itemContext.sizeId}
            className={cn("truncate text-muted-foreground text-xs", size === "sm" && "text-[11px] leading-snug")}
          >
            {formatBytes(dto.file? dto.file.size : dto.fileSize)}
          </span>
          {itemContext.fileState.error && (
            <span id={itemContext.messageId} className="text-destructive text-xs">
              {itemContext.fileState.error}
            </span>
          )}
        </>
      )}
    </ItemMetadataPrimitive>
  );
}

interface FileUploadItemProgressProps extends React.ComponentProps<"div"> {
  variant?: "linear" | "circular" | "fill";
  size?: number;
  asChild?: boolean;
  forceMount?: boolean;
}

function FileUploadItemProgress(props: FileUploadItemProgressProps) {
  const { variant = "linear", size = 40, asChild, forceMount, className, ...progressProps } = props;
  const itemContext = useFileUploadItemContext(ITEM_PROGRESS_NAME);

  if (!itemContext.fileState) return null;
  const shouldRender = forceMount || itemContext.fileState.progress !== 100;
  if (!shouldRender) return null;

  const ItemProgressPrimitive = asChild ? SlotPrimitive.Slot : "div";

  switch (variant) {
    case "circular": {
      const circumference = 2 * Math.PI * ((size - 4) / 2);
      const strokeDashoffset = circumference - (itemContext.fileState.progress / 100) * circumference;

      return (
        <ItemProgressPrimitive
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={itemContext.fileState.progress}
          aria-valuetext={`${itemContext.fileState.progress}%`}
          aria-labelledby={itemContext.nameId}
          data-slot="file-upload-progress"
          {...progressProps}
          className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2", className)}
        >
          <svg
            className="-rotate-90 transform"
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            fill="none"
            stroke="currentColor"
          >
            <circle className="text-primary/20" strokeWidth="2" cx={size / 2} cy={size / 2} r={(size - 4) / 2} />
            <circle
              className="text-primary transition-[stroke-dashoffset] duration-300 ease-linear"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              cx={size / 2}
              cy={size / 2}
              r={(size - 4) / 2}
            />
          </svg>
        </ItemProgressPrimitive>
      );
    }

    case "fill": {
      const progressPercentage = itemContext.fileState.progress;
      const topInset = 100 - progressPercentage;

      return (
        <ItemProgressPrimitive
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercentage}
          aria-valuetext={`${progressPercentage}%`}
          aria-labelledby={itemContext.nameId}
          data-slot="file-upload-progress"
          {...progressProps}
          className={cn("absolute inset-0 bg-primary/50 transition-[clip-path] duration-300 ease-linear", className)}
          style={{ clipPath: `inset(${topInset}% 0% 0% 0%)` }}
        />
      );
    }

    default:
      return (
        <ItemProgressPrimitive
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={itemContext.fileState.progress}
          aria-valuetext={`${itemContext.fileState.progress}%`}
          aria-labelledby={itemContext.nameId}
          data-slot="file-upload-progress"
          {...progressProps}
          className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-primary/20", className)}
        >
          <div
            className="h-full w-full flex-1 bg-primary transition-transform duration-300 ease-linear"
            style={{ transform: `translateX(-${100 - itemContext.fileState.progress}%)` }}
          />
        </ItemProgressPrimitive>
      );
  }
}

interface FileUploadItemDeleteProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

function FileUploadItemDelete(props: FileUploadItemDeleteProps) {
  const { asChild, onClick: onClickProp, ...deleteProps } = props;
  const store = useStoreContext(ITEM_DELETE_NAME);
  const itemContext = useFileUploadItemContext(ITEM_DELETE_NAME);

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event);
      if (!itemContext.fileState || event.defaultPrevented) return;
      store.dispatch({ type: "REMOVE_FILE", id: itemContext.id });
    },
    [store, itemContext, onClickProp]
  );

  if (!itemContext.fileState) return null;

  const ItemDeletePrimitive = asChild ? SlotPrimitive.Slot : "button";

  return (
    <ItemDeletePrimitive
      type="button"
      aria-controls={itemContext.id}
      aria-describedby={itemContext.nameId}
      data-slot="file-upload-item-delete"
      {...deleteProps}
      onClick={onClick}
    />
  );
}

interface FileUploadClearProps extends React.ComponentProps<"button"> {
  forceMount?: boolean;
  asChild?: boolean;
}

function FileUploadClear(props: FileUploadClearProps) {
  const { asChild, forceMount, disabled, onClick: onClickProp, ...clearProps } = props;
  const context = useFileUploadContext(CLEAR_NAME);
  const store = useStoreContext(CLEAR_NAME);
  const fileCount = useStore((state) => state.files.size);
  const isDisabled = disabled || context.disabled;

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;
      store.dispatch({ type: "CLEAR" });
    },
    [store, onClickProp]
  );

  const shouldRender = forceMount || fileCount > 0;
  if (!shouldRender) return null;

  const ClearPrimitive = asChild ? SlotPrimitive.Slot : "button";

  return (
    <ClearPrimitive
      type="button"
      aria-controls={context.listId}
      data-slot="file-upload-clear"
      data-disabled={isDisabled ? "" : undefined}
      {...clearProps}
      disabled={isDisabled}
      onClick={onClick}
    />
  );
}

export {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
  FileUploadList,
  FileUploadItem,
  FileUploadItemPreview,
  FileUploadItemMetadata,
  FileUploadItemProgress,
  FileUploadItemDelete,
  FileUploadClear,
  useStore as useFileUpload,
};