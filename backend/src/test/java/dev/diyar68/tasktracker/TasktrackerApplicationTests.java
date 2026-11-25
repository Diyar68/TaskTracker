package dev.diyar68.tasktracker;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

class TasktrackerApplicationTests {

    @TempDir
    Path tempDir;

    @Test
    void taskCrudAndStatusSurviveApplicationRestart() throws Exception {
        Path database = tempDir.resolve("data/tasks.db");
        String taskPath;
        try (var app = start(database)) {
            assertThat(request(app, "GET", "/tasks", null)).isEqualTo("[]");
            String created = request(app, "POST", "/tasks", """
                    {"description":"Initial task"}
                    """);
            assertThat(created).contains("Initial task", "TODO", "createdAt", "updatedAt");
            var id = Pattern.compile("\"id\"\\s*:\\s*(\\d+)").matcher(created);
            assertThat(id.find()).isTrue();
            taskPath = "/tasks/" + id.group(1);

            assertThat(request(app, "PUT", taskPath, """
                    {"description":"Updated task"}
                    """)).contains("Updated task");
            for (String status : new String[]{"IN_PROGRESS", "DONE", "TODO", "DONE"}) {
                assertThat(request(app, "PATCH", taskPath + "/status",
                        "{\"status\":\"" + status + "\"}")).contains(status);
            }
        }

        assertThat(Files.isRegularFile(database)).isTrue();
        try (var app = start(database)) {
            assertThat(request(app, "GET", "/tasks", null))
                    .contains("Updated task", "DONE").doesNotContain("Initial task");
            request(app, "DELETE", taskPath, null);
            assertThat(request(app, "GET", "/tasks", null)).isEqualTo("[]");
        }
    }

    private ConfigurableApplicationContext start(Path database) {
        return new SpringApplicationBuilder(TasktrackerApplication.class)
                .run("--server.port=0", "--tasktracker.database.path=" + database);
    }

    private String request(ConfigurableApplicationContext app, String method, String path, String json)
            throws Exception {
        int port = ((WebServerApplicationContext) app).getWebServer().getPort();
        var request = HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, json == null ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(json))
                .build();
        try (var client = HttpClient.newHttpClient()) {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            assertThat(response.statusCode()).as("%s %s: %s", method, path, response.body())
                    .isEqualTo(200);
            return response.body();
        }
    }
}
