from types import SimpleNamespace

import httpx
import pytest

from src import cli, github_submissions


@pytest.mark.parametrize("export_fails", [False, True])
def test_submission_credentials_and_deferred_closure(
    monkeypatch, tmp_path, export_fails
):
    article = "https://user:password@articles.example/post"
    unavailable = "https://articles.example/unavailable"
    events = []
    pages_fetched = []

    def request(req):
        if req.url.host != "api.github.com":
            assert pages_fetched == ["1", "2"]
            assert "authorization" not in req.headers
            if req.url.path == "/unavailable":
                return httpx.Response(503)
            if req.url.host == "articles.example":
                return httpx.Response(
                    302, headers={"Location": "https://redirect.example/post"}
                )
            return httpx.Response(200, text="<title>Article</title><p>Text</p>")

        assert req.headers["authorization"] == "Bearer test-token"
        if req.method == "GET":
            assert req.url.params["state"] == "open"
            assert req.url.params["labels"] == "community-submission,approved"
            page = req.url.params.get("page", "1")
            pages_fetched.append(page)
            if page == "1":
                next_url = req.url.copy_set_param("page", "2")
                return httpx.Response(
                    200,
                    json=[{"number": 3, "body": unavailable}],
                    headers={"Link": f'<{next_url}>; rel="next"'},
                )
            assert page == "2"
            return httpx.Response(
                200,
                json=[
                    {"number": 1, "body": article},
                    {
                        "number": 2,
                        "body": article,
                    },  # Duplicate in the same unpublished batch.
                ],
            )
        events.append((req.method, req.url.path.split("/")[5]))
        return httpx.Response(200)

    new_client = httpx.Client
    monkeypatch.setattr(
        httpx,
        "Client",
        lambda **kwargs: new_client(transport=httpx.MockTransport(request), **kwargs),
    )
    monkeypatch.setenv("COMMUNITY_REPO", "example/community")
    monkeypatch.setenv("COMMUNITY_GITHUB_TOKEN", "test-token")
    monkeypatch.setattr(cli, "DEFAULT_PROCESSED_URLS_PATH", tmp_path / "processed.json")
    monkeypatch.setattr(
        github_submissions,
        "prefilter_post",
        lambda *_: SimpleNamespace(should_skip=False),
    )
    monkeypatch.setattr(
        github_submissions,
        "process_posts",
        lambda posts, **_: ([object()], [posts[0].url]),
    )

    def export(**_):
        events.append("export")
        if export_fails:
            raise RuntimeError("export failed")

    monkeypatch.setattr(github_submissions, "export_dataset", export)
    pending_path = tmp_path / "pending.json"
    if export_fails:
        with pytest.raises(RuntimeError, match="export failed"):
            github_submissions.process_approved_issues(pending_path)
        assert not pending_path.exists()
        assert events == ["export"]
    else:
        assert github_submissions.process_approved_issues(pending_path) == 1
        assert events == ["export"]
        github_submissions.finalize_published_issues(pending_path)
        assert events == [
            "export",
            ("POST", "1"),
            ("PATCH", "1"),
            ("POST", "2"),
            ("PATCH", "2"),
        ]
