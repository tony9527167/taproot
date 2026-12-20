import type { ComponentType, VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

interface AsyncViewProps<Props extends object> {
  load: () => Promise<ComponentType<Props>>;
  componentProps: Props;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  onReady?: () => void;
}

type AsyncState<Props> = { status: 'loading' } | { status: 'ready'; Component: ComponentType<Props> } | { status: 'error' };

export function AsyncView<Props extends object>({ load, componentProps, loadingLabel, errorLabel, retryLabel, onReady }: AsyncViewProps<Props>): VNode {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AsyncState<Props>>({ status: 'loading' });
  const onReadyRef = useRef(onReady);

  onReadyRef.current = onReady;

  useEffect(() => {
    let active = true;

    setState({ status: 'loading' });
    void load().then(
      (Component) => {
        if (active) {
          setState({ status: 'ready', Component });
        }
      },
      () => {
        if (active) {
          setState({ status: 'error' });
        }
      }
    );

    return () => {
      active = false;
    };
  }, [load, attempt]);

  useEffect(() => {
    if (state.status === 'ready') {
      onReadyRef.current?.();
    }
  }, [state.status]);

  if (state.status === 'loading') {
    return (
      <p role="status" data-async-pending="true">
        {loadingLabel}
      </p>
    );
  }

  if (state.status === 'error') {
    return (
      <div role="alert" class="rounded-box border border-error bg-base-200 p-4">
        <p>{errorLabel}</p>
        <button
          class="btn btn-sm mt-3"
          type="button"
          onClick={() => {
            setState({ status: 'loading' });
            setAttempt((value) => value + 1);
          }}
        >
          {retryLabel}
        </button>
      </div>
    );
  }

  const Component = state.Component;

  return <Component {...componentProps} />;
}
