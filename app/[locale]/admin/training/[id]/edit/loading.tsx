export default function EditCourseLoading() {
  return (
    <div
      className="mx-auto w-full max-w-page px-4 py-6 sm:px-6 sm:py-8 space-y-6"
      aria-hidden="true"
    >
      {/* Top Header Section */}
      <div className="space-y-2.5">
        {/* Breadcrumb */}
        <div
          className="animate-pulse rounded max-w-full"
          style={{ width: 208, height: 16, backgroundColor: "#dcd9d2" }}
        />

        {/* Title Area + Top-Right Action Buttons */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            {/* H1 Title */}
            <div
              className="animate-pulse rounded-lg max-w-full"
              style={{ width: 288, height: 36, backgroundColor: "#dcd9d2" }}
            />
            {/* Subtitle */}
            <div
              className="animate-pulse rounded max-w-full"
              style={{ width: 176, height: 16, backgroundColor: "#e2dfd8" }}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="animate-pulse rounded-full"
              style={{ width: 112, height: 36, backgroundColor: "#dcd9d2" }}
            />
            <div
              className="animate-pulse rounded-full"
              style={{ width: 96, height: 36, backgroundColor: "#dcd9d2" }}
            />
            <div
              className="animate-pulse rounded-full"
              style={{ width: 144, height: 36, backgroundColor: "#dcd9d2" }}
            />
          </div>
        </div>
      </div>

      {/* Chapters Card Container */}
      <div className="rounded-xl border border-[var(--color-line-2)] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line-2)]">
          <div
            className="animate-pulse rounded"
            style={{ width: 96, height: 20, backgroundColor: "#dcd9d2" }}
          />
          <div
            className="animate-pulse rounded"
            style={{ width: 80, height: 16, backgroundColor: "#e2dfd8" }}
          />
        </div>

        <div className="divide-y divide-[var(--color-line-2)]">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-4 py-4"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {/* Chapter Index Number */}
                <div
                  className="animate-pulse shrink-0 rounded mt-0.5"
                  style={{ width: 20, height: 20, backgroundColor: "#dcd9d2" }}
                />
                {/* 3 Stacked Text Lines (Title, Description, Metadata) */}
                <div className="space-y-2 flex-1 max-w-note">
                  <div
                    className="animate-pulse rounded max-w-full"
                    style={{
                      width: 160,
                      height: 16,
                      backgroundColor: "#dcd9d2",
                    }}
                  />
                  <div
                    className="animate-pulse rounded max-w-full"
                    style={{
                      width: 256,
                      height: 14,
                      backgroundColor: "#e2dfd8",
                    }}
                  />
                  <div
                    className="animate-pulse rounded max-w-full"
                    style={{
                      width: 140,
                      height: 14,
                      backgroundColor: "#e2dfd8",
                    }}
                  />
                </div>
              </div>

              {/* Right Action Icons */}
              <div className="flex items-center gap-2 shrink-0 pt-1">
                <div
                  className="animate-pulse rounded"
                  style={{ width: 20, height: 20, backgroundColor: "#e2dfd8" }}
                />
                <div
                  className="animate-pulse rounded"
                  style={{ width: 20, height: 20, backgroundColor: "#e2dfd8" }}
                />
                <div
                  className="animate-pulse rounded"
                  style={{ width: 20, height: 20, backgroundColor: "#e2dfd8" }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <div
            className="animate-pulse rounded-full"
            style={{ width: 144, height: 40, backgroundColor: "#dcd9d2" }}
          />
        </div>
      </div>
    </div>
  );
}
