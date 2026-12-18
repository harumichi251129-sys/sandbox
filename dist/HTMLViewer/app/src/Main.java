
import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import javafx.concurrent.Worker;

import java.io.File;
import java.net.URL;
import java.nio.file.Path;
import java.nio.file.Paths;

public class Main extends Application {

    public void start(Stage stage) throws Exception {
        WebView web = new WebView();

        // Find the folder containing Main.jar
        URL location = Main.class
            .getProtectionDomain()
            .getCodeSource()
            .getLocation();

        Path jarPath = Paths.get(location.toURI());
        Path appDir = jarPath.getParent();

        // HTML is stored outside the JAR
        Path html = appDir.resolve("src").resolve("index.html");

        System.out.println("HTML: " + html);

        if (!html.toFile().exists()) {
            throw new RuntimeException(
                "index.html not found: " + html
            );
        }

        web.getEngine().getLoadWorker().stateProperty().addListener(
            (obs, oldState, newState) -> {
                System.out.println("HTML Load: " + newState);

                if (newState == Worker.State.FAILED) {
                    System.out.println(
                        web.getEngine()
                            .getLoadWorker()
                            .getException()
                    );
                }
            }
        );

        web.getEngine().setOnError(event -> {
            System.out.println("WebView Error: " + event.getMessage());
        });

        web.getEngine().load(html.toUri().toString());

        stage.setScene(new Scene(web));
        stage.setTitle("HTML Viewer");
        stage.setMaximized(true);
        stage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}
